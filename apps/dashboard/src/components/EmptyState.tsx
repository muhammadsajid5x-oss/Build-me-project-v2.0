type EmptyStateProps = {
  message?: string;
};

export default function EmptyState({
  message = "No data available.",
}: Readonly<EmptyStateProps>) {
  return (
    <output
      className="block p-8 text-black"
      style={{ fontFamily: "var(--font-dashboard)" }}
    >
      {message}
    </output>
  );
}
