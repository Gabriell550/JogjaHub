interface ErrorStateProps {
  title: string;
  message?: string;
}

export function ErrorState({ title, message }: ErrorStateProps) {
  return (
    <div className="border border-[#B91C1C] bg-[#FEF2F2] p-8 text-center">
      <h3 className="font-display text-lg font-medium text-[#991B1B]">{title}</h3>
      {message ? <p className="mt-2 text-sm text-[#B91C1C]">{message}</p> : null}
    </div>
  );
}
