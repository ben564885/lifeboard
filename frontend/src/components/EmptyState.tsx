type EmptyStateProps = {
  title: string;
  description: string;
};

const EmptyState = ({ title, description }: EmptyStateProps) => (
  <div className="rounded-3xl border border-white/40 bg-white/65 p-10 text-center shadow-soft backdrop-blur-md">
    <h3 className="text-xl font-semibold text-slate-700">{title}</h3>
    <p className="mt-2 text-sm text-slate-500">{description}</p>
  </div>
);

export default EmptyState;
