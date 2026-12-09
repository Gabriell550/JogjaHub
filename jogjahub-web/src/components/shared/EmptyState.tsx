interface EmptyStateProps {
  title: string;
  description?: string;
}

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="border border-dashed border-[#E2BFB0] bg-[#FFFCF8] p-8 text-center">
      <h3 className="font-display text-lg font-medium text-[#121C2A]">{title}</h3>
      {description ? <p className="mt-2 text-sm text-[#5A4136]">{description}</p> : null}
    </div>
  );
}
