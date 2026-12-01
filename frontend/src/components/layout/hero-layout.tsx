/**
 * Kirish ekranlari. Telefon: tepada rasm, pastda koʻtarilib turuvchi oq varaq.
 * Planshet va kompyuter: chapda rasm, oʻngda matn.
 */
export function HeroLayout({ art, children }: { art: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col bg-card md:grid md:grid-cols-2">
      <div className="relative min-h-64 flex-1 overflow-hidden bg-linear-to-b from-white to-sky md:min-h-dvh md:bg-linear-to-br">
        {art}
      </div>
      <div className="relative -mt-8 flex flex-col justify-center rounded-t-3xl bg-card px-6 pt-8 pb-8 shadow-soft md:mt-0 md:rounded-none md:shadow-none">
        <div className="mx-auto w-full max-w-md">{children}</div>
      </div>
    </main>
  );
}
