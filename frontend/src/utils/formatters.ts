export class CurrencyFormatter {
  private static readonly formatter = new Intl.NumberFormat("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  public static formatLkr(amount: number): string {
    return `LKR ${this.formatter.format(amount)}`;
  }

  public static formatKg(weight: number): string {
    return `${weight.toLocaleString("en-LK", { maximumFractionDigits: 1 })} kg`;
  }
}
