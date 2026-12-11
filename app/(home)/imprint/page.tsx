import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Imprint',
};

// TODO: replace every [placeholder] with the real details before publishing.
export default function ImprintPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-6 py-16 md:py-24">
      <h1 className="text-3xl font-bold tracking-tight">Imprint</h1>

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Information according to § 5 DDG</h2>
        <p className="text-fd-muted-foreground">
          [Full name]
          <br />
          [Street and number]
          <br />
          [Postcode and city]
          <br />
          [Country]
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Contact</h2>
        <p className="text-fd-muted-foreground">Email: [contact email]</p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Responsible for content according to § 18 (2) MStV</h2>
        <p className="text-fd-muted-foreground">[Full name, address as above]</p>
      </section>
    </main>
  );
}
