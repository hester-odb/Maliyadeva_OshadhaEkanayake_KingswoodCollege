"""Encapsulated Sri Lankan Agricultural AI Agent service with local DB tool execution and optional Gemini synthesis."""

from __future__ import annotations

import json
import re
import urllib.error
import urllib.request
from typing import Any

from app.domain_constants import SRI_LANKA_DISTRICTS
from app.models.user import User
from app.services.listing_service import ListingService
from app.services.market_service import MarketService
from app.services.order_service import OrderService
from app.services.storage_service import StorageService


class AgriAgentService:
    """Tool-augmented agricultural assistant grounded in local SQLite data."""

    _CENTRE_DISTRICT_HINTS: dict[str, str] = {
        "dambulla": "Matale",
        "peliyagoda": "Gampaha",
        "keppetipola": "Badulla",
        "thambuttegama": "Anuradhapura",
        "narahenpita": "Colombo",
        "veyangoda": "Gampaha",
    }

    def __init__(
        self,
        *,
        market_service: MarketService,
        listing_service: ListingService,
        storage_service: StorageService,
        order_service: OrderService,
        gemini_api_key: str = "",
        gemini_model: str = "gemini-2.5-flash",
    ) -> None:
        self._market = market_service
        self._listings = listing_service
        self._storage = storage_service
        self._orders = order_service
        self._gemini_api_key = gemini_api_key
        self._gemini_model = gemini_model

    def get_capabilities(self) -> dict[str, Any]:
        return {
            "agent_name": "GoviMind AI",
            "engine": "gemini-enhanced" if self._gemini_api_key else "local-agent",
            "tools": [
                "lookup_dec_prices",
                "simulate_spoilage_profit",
                "search_harvest_listings",
                "find_cold_storage",
                "get_account_summary",
            ],
            "sample_prompts": [
                "Compare Tomato wholesale prices across DECs",
                "Simulate 1000kg Carrot for 5 days with cold storage",
                "Find cold storage hubs near Matale",
                "Show Grade A harvest listings available now",
            ],
        }

    def chat(
        self,
        *,
        message: str,
        history: list[dict[str, str]],
        actor: User | None = None,
    ) -> dict[str, Any]:
        parsed = self._parse_intent(message)
        tool_calls: list[dict[str, Any]] = []
        observations: dict[str, Any] = {}
        actions: list[dict[str, str]] = []

        # 1. Execute appropriate local database tools
        if parsed["wants_simulation"] and parsed["crop"]:
            sim = self._tool_simulate(
                crop_name=parsed["crop"],
                quantity_kg=parsed["quantity_kg"],
                holding_days=parsed["holding_days"],
                use_cold_storage=parsed["use_cold_storage"],
                tool_calls=tool_calls,
            )
            if sim:
                observations["simulation"] = sim
                actions.append(
                    {
                        "label": "Open Profit Optimizer",
                        "type": "navigate",
                        "page": "prices",
                    }
                )

        if parsed["wants_prices"]:
            prices = self._tool_lookup_prices(
                crop_name=parsed["crop"],
                tool_calls=tool_calls,
            )
            observations["prices"] = prices
            if not any(a["page"] == "prices" for a in actions):
                actions.append(
                    {
                        "label": "View DEC Price Board",
                        "type": "navigate",
                        "page": "prices",
                    }
                )

        if parsed["wants_storage"]:
            facilities = self._tool_find_storage(
                district=parsed["district"],
                min_kg=parsed["quantity_kg"] if parsed["has_explicit_qty"] else None,
                tool_calls=tool_calls,
            )
            observations["facilities"] = facilities
            actions.append(
                {
                    "label": "Explore Cold-Storage Hub",
                    "type": "navigate",
                    "page": "storage",
                }
            )

        if parsed["wants_listings"]:
            listings = self._tool_search_listings(
                crop_name=parsed["crop"],
                district=parsed["district"],
                grade=parsed["grade"],
                tool_calls=tool_calls,
            )
            observations["listings"] = listings
            actions.append(
                {
                    "label": "Browse Harvest Market",
                    "type": "navigate",
                    "page": "marketplace",
                }
            )

        if parsed["wants_workspace"] or (
            actor is not None and not tool_calls
        ):
            summary = self._tool_account_summary(actor=actor, tool_calls=tool_calls)
            observations["account"] = summary
            actions.append(
                {
                    "label": "Open My Workspace" if actor else "Sign In / Demo Accounts",
                    "type": "navigate",
                    "page": "dashboard" if actor else "auth",
                }
            )

        # General overview fallback when user asks a broad question
        if not tool_calls:
            observations["prices"] = self._tool_lookup_prices(
                crop_name=parsed["crop"], tool_calls=tool_calls
            )
            observations["facilities"] = self._tool_find_storage(
                district=parsed["district"], min_kg=None, tool_calls=tool_calls
            )
            actions.extend(
                [
                    {"label": "DEC Prices & Optimizer", "type": "navigate", "page": "prices"},
                    {"label": "Cold-Storage Hub", "type": "navigate", "page": "storage"},
                ]
            )

        # 2. Synthesize answer (optional Gemini API when configured, with deterministic fallback)
        reply_text = ""
        engine_used = "local-agent"
        if self._gemini_api_key:
            gemini_reply = self._try_gemini_synthesis(
                message=message,
                history=history,
                observations=observations,
                actor=actor,
            )
            if gemini_reply:
                reply_text = gemini_reply
                engine_used = "gemini-enhanced"

        if not reply_text:
            reply_text = self._compose_local_reply(
                parsed=parsed,
                observations=observations,
                actor=actor,
            )

        suggestions = self._build_suggestions(parsed=parsed, actor=actor)

        return {
            "reply": reply_text,
            "engine": engine_used,
            "tool_calls": tool_calls,
            "actions": actions[:3],
            "suggestions": suggestions,
        }

    def _parse_intent(self, message: str) -> dict[str, Any]:
        lower = message.lower()

        crops = self._market.list_crops()
        matched_crop: str | None = None
        for crop in sorted(crops, key=len, reverse=True):
            base = crop.split("(")[0].strip().lower()
            if crop.lower() in lower or (base and base in lower):
                matched_crop = crop
                break

        matched_district: str | None = None
        for district in SRI_LANKA_DISTRICTS:
            if district.lower() in lower:
                matched_district = district
                break
        if not matched_district:
            for hint, dist in self._CENTRE_DISTRICT_HINTS.items():
                if hint in lower:
                    matched_district = dist
                    break

        qty_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:kg|kilo|kilograms?)\b", lower)
        has_explicit_qty = qty_match is not None
        quantity_kg = float(qty_match.group(1)) if qty_match else 1000.0
        quantity_kg = max(10.0, min(quantity_kg, 250_000.0))

        days_match = re.search(r"(\d+)\s*(?:day|days|d)\b", lower)
        holding_days = int(days_match.group(1)) if days_match else 4
        holding_days = max(0, min(holding_days, 30))

        grade_match = re.search(r"\bgrade\s*([abc])\b", lower)
        grade = grade_match.group(1).upper() if grade_match else None

        use_cold_storage = not (
            "without cold" in lower or "no cold" in lower or "ambient" in lower
        )

        wants_simulation = any(
            kw in lower
            for kw in (
                "simulate",
                "profit",
                "spoil",
                "spoilage",
                "loss",
                "optimizer",
                "best market",
                "best dec",
                "where should i sell",
                "holding",
            )
        )
        wants_prices = any(
            kw in lower
            for kw in (
                "price",
                "rate",
                "wholesale",
                "dec",
                "economic centre",
                "compare",
                "dambulla",
                "peliyagoda",
                "keppetipola",
                "thambuttegama",
                "narahenpita",
                "veyangoda",
            )
        )
        wants_storage = any(
            kw in lower
            for kw in (
                "cold",
                "storage",
                "chiller",
                "warehouse",
                "vault",
                "preserve",
                "store",
                "capacity",
            )
        )
        wants_listings = any(
            kw in lower
            for kw in (
                "buy",
                "listing",
                "batch",
                "harvest",
                "market",
                "sell",
                "available",
                "grade",
                "stock",
            )
        )
        wants_workspace = any(
            kw in lower
            for kw in (
                "my order",
                "my listing",
                "my booking",
                "workspace",
                "dashboard",
                "account",
                "status",
            )
        )

        if wants_simulation and not matched_crop:
            matched_crop = crops[0] if crops else "Tomato"

        if not (wants_simulation or wants_prices or wants_storage or wants_listings or wants_workspace):
            if matched_crop:
                wants_prices = True
                wants_listings = True
            elif matched_district:
                wants_listings = True
                wants_storage = True

        return {
            "crop": matched_crop,
            "district": matched_district,
            "grade": grade,
            "quantity_kg": quantity_kg,
            "has_explicit_qty": has_explicit_qty,
            "holding_days": holding_days,
            "use_cold_storage": use_cold_storage,
            "wants_simulation": wants_simulation,
            "wants_prices": wants_prices,
            "wants_storage": wants_storage,
            "wants_listings": wants_listings,
            "wants_workspace": wants_workspace,
        }

    def _tool_lookup_prices(
        self, *, crop_name: str | None, tool_calls: list[dict[str, Any]]
    ) -> list[dict[str, Any]]:
        rows = self._market.list_prices(crop_name=crop_name)
        rows_sorted = sorted(rows, key=lambda r: r["avg_price_lkr"], reverse=True)
        tool_calls.append(
            {
                "tool": "lookup_dec_prices",
                "args": {"crop_name": crop_name or "all"},
                "result_summary": f"Retrieved {len(rows_sorted)} DEC price quotes",
            }
        )
        return rows_sorted[:12]

    def _tool_simulate(
        self,
        *,
        crop_name: str,
        quantity_kg: float,
        holding_days: int,
        use_cold_storage: bool,
        tool_calls: list[dict[str, Any]],
    ) -> dict[str, Any] | None:
        prices = self._market.list_prices(crop_name=crop_name)
        if not prices:
            return None
        avg_market = sum(p["avg_price_lkr"] for p in prices) / len(prices)
        estimated_farm_cost = round(max(10.0, avg_market * 0.55), 2)
        report = self._market.simulate_spoilage_and_profit(
            {
                "crop_name": crop_name,
                "quantity_kg": quantity_kg,
                "holding_days": holding_days,
                "use_cold_storage": use_cold_storage,
                "storage_rate_per_kg_day_lkr": 3.2 if use_cold_storage else 0.0,
                "farm_gate_cost_per_kg_lkr": estimated_farm_cost,
            }
        )
        rec = report.get("recommended_centre")
        tool_calls.append(
            {
                "tool": "simulate_spoilage_profit",
                "args": {
                    "crop_name": crop_name,
                    "quantity_kg": quantity_kg,
                    "holding_days": holding_days,
                    "use_cold_storage": use_cold_storage,
                },
                "result_summary": (
                    f"Best DEC: {rec['centre_name']} (LKR {rec['net_profit_lkr']:,.2f})"
                    if rec
                    else "Simulation completed"
                ),
            }
        )
        return report

    def _tool_search_listings(
        self,
        *,
        crop_name: str | None,
        district: str | None,
        grade: str | None,
        tool_calls: list[dict[str, Any]],
    ) -> list[dict[str, Any]]:
        items = self._listings.list_listings(
            {
                "crop": crop_name,
                "district": district,
                "grade": grade,
                "status": "active",
            }
        )
        tool_calls.append(
            {
                "tool": "search_harvest_listings",
                "args": {
                    "crop": crop_name or "any",
                    "district": district or "all",
                    "grade": grade or "all",
                },
                "result_summary": f"Found {len(items)} active harvest batch(es)",
            }
        )
        return items[:6]

    def _tool_find_storage(
        self,
        *,
        district: str | None,
        min_kg: float | None,
        tool_calls: list[dict[str, Any]],
    ) -> list[dict[str, Any]]:
        facilities = self._storage.list_facilities(
            district=district,
            min_available_kg=min_kg,
        )
        if not facilities and district:
            facilities = self._storage.list_facilities()
        tool_calls.append(
            {
                "tool": "find_cold_storage",
                "args": {"district": district or "all", "min_available_kg": min_kg},
                "result_summary": f"Found {len(facilities)} cold-storage hub(s)",
            }
        )
        return facilities[:5]

    def _tool_account_summary(
        self, *, actor: User | None, tool_calls: list[dict[str, Any]]
    ) -> dict[str, Any]:
        if actor is None:
            tool_calls.append(
                {
                    "tool": "get_account_summary",
                    "args": {"authenticated": False},
                    "result_summary": "Guest visitor (not signed in)",
                }
            )
            return {"authenticated": False}

        orders = self._orders.list_orders_for_actor(actor)
        bookings = self._storage.list_bookings_for_actor(actor)
        my_listings = (
            self._listings.list_listings({"farmer_id": actor.id})
            if actor.role == "farmer"
            else []
        )
        tool_calls.append(
            {
                "tool": "get_account_summary",
                "args": {"role": actor.role, "district": actor.district},
                "result_summary": (
                    f"{len(orders)} orders, {len(bookings)} bookings, {len(my_listings)} listings"
                ),
            }
        )
        return {
            "authenticated": True,
            "user": actor.to_dict(),
            "orders_count": len(orders),
            "bookings_count": len(bookings),
            "listings_count": len(my_listings),
            "orders": orders[:4],
            "bookings": bookings[:4],
        }

    def _compose_local_reply(
        self,
        *,
        parsed: dict[str, Any],
        observations: dict[str, Any],
        actor: User | None,
    ) -> str:
        sections: list[str] = []

        if "simulation" in observations:
            sim = observations["simulation"]
            rec = sim.get("recommended_centre")
            if rec:
                cold_note = (
                    f"Cold storage saves **{rec['saved_kg_vs_ambient']:,.1f} kg** vs ambient transport."
                    if sim["use_cold_storage"] and rec["saved_kg_vs_ambient"] > 0
                    else f"Ambient spoilage loss is **{rec['spoilage_percent']}%** ({rec['spoiled_kg']:,.1f} kg lost)."
                )
                sections.append(
                    f"**Spoilage & Profit Analysis ({sim['quantity_kg']:,.0f} kg {sim['crop_name']}, {sim['holding_days']} days):**\n"
                    f"- Best destination: **{rec['centre_name']}** ({rec['district']})\n"
                    f"- Avg wholesale price: **LKR {rec['avg_price_lkr']:,.2f}/kg** | Sellable: **{rec['sellable_kg']:,.1f} kg**\n"
                    f"- Estimated net profit: **LKR {rec['net_profit_lkr']:,.2f}**\n"
                    f"- {cold_note}"
                )

        if "prices" in observations and observations["prices"]:
            prices = observations["prices"]
            if parsed["crop"]:
                top = prices[:4]
                lines = [
                    f"- **{p['centre_name']}**: LKR {p['avg_price_lkr']:,.2f}/kg (range {p['min_price_lkr']:,.0f}–{p['max_price_lkr']:,.0f})"
                    for p in top
                ]
                sections.append(
                    f"**Today's {parsed['crop']} DEC Wholesale Rates:**\n" + "\n".join(lines)
                )
            else:
                top = prices[:4]
                lines = [
                    f"- **{p['crop_name']}** at {p['centre_name']}: **LKR {p['avg_price_lkr']:,.2f}/kg**"
                    for p in top
                ]
                sections.append("**Top Wholesale Quotes Across Sri Lankan DECs:**\n" + "\n".join(lines))

        if "facilities" in observations:
            facilities = observations["facilities"]
            if facilities:
                lines = [
                    f"- **{f['name']}** ({f['district']}, {f['temperature_range_c']}): "
                    f"**{f['available_capacity_kg']:,.0f} kg** free at **LKR {f['rate_per_kg_day_lkr']:,.2f}/kg/day**"
                    for f in facilities[:3]
                ]
                sections.append("**Available Cold-Storage Hubs:**\n" + "\n".join(lines))
            else:
                sections.append("No matching cold-storage hubs currently have open capacity.")

        if "listings" in observations:
            listings = observations["listings"]
            if listings:
                lines = [
                    f"- **{l['crop_name']} (Grade {l['grade']})** in {l['district']}: "
                    f"**{l['available_kg']:,.0f} kg** @ **LKR {l['price_per_kg_lkr']:,.2f}/kg**"
                    for l in listings[:4]
                ]
                sections.append("**Active Marketplace Batches:**\n" + "\n".join(lines))
            else:
                sections.append(
                    "No active harvest listings matched that exact filter — try clearing the district or grade filter."
                )

        if "account" in observations:
            acct = observations["account"]
            if acct.get("authenticated"):
                u = acct["user"]
                sections.append(
                    f"**Your Workspace ({u['full_name']} — {u['role'].replace('_', ' ')}):**\n"
                    f"- Active listings: **{acct['listings_count']}** | Purchase orders: **{acct['orders_count']}** | Cold-storage bookings: **{acct['bookings_count']}**"
                )
            else:
                sections.append(
                    "You are browsing as a guest. Sign in (or use a 1-click Demo Account) to view your orders, publish harvests, or reserve cold-storage space."
                )

        if not sections:
            greeting_name = f", {actor.full_name.split(' ')[0]}" if actor else ""
            return (
                f"Ayubowan{greeting_name}! I am **GoviMind AI**, your local Sri Lankan agricultural advisor. "
                "Ask me to compare DEC wholesale prices, simulate post-harvest spoilage & profit, find cold-storage hubs, or search active harvest batches."
            )

        return "\n\n".join(sections)

    def _try_gemini_synthesis(
        self,
        *,
        message: str,
        history: list[dict[str, str]],
        observations: dict[str, Any],
        actor: User | None,
    ) -> str | None:
        system_instruction = (
            "You are GoviMind AI, an encapsulated Sri Lankan agricultural supply-chain advisor inside GoviLink. "
            "Answer concisely and accurately using ONLY the verified local database observations provided in JSON. "
            "Use LKR currency and kg units. Keep responses structured with short bullet points."
        )
        prompt_context = json.dumps(
            {
                "actor": actor.to_dict() if actor else {"role": "guest"},
                "history": history[-4:],
                "user_question": message,
                "local_database_observations": observations,
            },
            default=str,
        )
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self._gemini_model}:generateContent?key={self._gemini_api_key}"
        )
        body = json.dumps(
            {
                "systemInstruction": {"parts": [{"text": system_instruction}]},
                "contents": [{"role": "user", "parts": [{"text": prompt_context}]}],
                "generationConfig": {"temperature": 0.3, "maxOutputTokens": 450},
            }
        ).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=body,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=8) as resp:
                raw = json.loads(resp.read().decode("utf-8"))
            candidates = raw.get("candidates", [])
            if candidates:
                parts = candidates[0].get("content", {}).get("parts", [])
                text = "".join(p.get("text", "") for p in parts).strip()
                if text:
                    return text
        except (urllib.error.URLError, TimeoutError, ValueError, KeyError):
            return None
        return None

    def _build_suggestions(
        self, *, parsed: dict[str, Any], actor: User | None
    ) -> list[str]:
        suggestions: list[str] = []
        if not parsed["wants_simulation"]:
            crop = parsed["crop"] or "Tomato"
            suggestions.append(f"Simulate 1000kg {crop} for 5 days with cold storage")
        if not parsed["wants_storage"]:
            suggestions.append("Find cold storage hubs near Matale")
        if not parsed["wants_listings"]:
            suggestions.append("Show Grade A harvest listings")
        if actor and not parsed["wants_workspace"]:
            suggestions.append("Check my workspace orders and bookings")
        return suggestions[:3]
