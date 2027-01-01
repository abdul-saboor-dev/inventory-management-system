export default function PlaceholderPage({ title, description }) {
  return (
    <section aria-labelledby="page-title" className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 id="page-title" className="text-2xl font-semibold tracking-tight">
        {title}
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#4c5a53]">{description}</p>
      <div className="mt-8 rounded-lg border border-dashed border-[#b9c4bd] bg-white px-5 py-10 text-center">
        <p className="text-sm font-medium">Nothing here yet.</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-[#4c5a53]">
          This screen is on the roadmap in PLAN.md and will be built in a later daily entry.
        </p>
      </div>
    </section>
  );
}
