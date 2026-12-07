/**
 * CT の週カードで、組み合わせの代わりに状態を示すラベル（「お休み」、祝日名、スキップの理由）。
 * CT 専用の Semantic トークン status-rest を使うため、汎用の Badge には variant を足さず、この部品で持つ。
 */
export const CTStatusLabel = ({ children }: { children: React.ReactNode }) => (
  <span className="inline-flex items-center justify-center rounded-full bg-status-rest px-2.5 py-0.5 text-xs font-semibold text-status-rest-foreground">
    {children}
  </span>
);
