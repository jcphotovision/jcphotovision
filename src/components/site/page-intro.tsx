import { cn } from "@/lib/utils";

export function PageIntro({
  eyebrow,
  title,
  lead,
  align = "left",
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
  align?: "left" | "center";
  children?: React.ReactNode;
}) {
  return (
    <section className="container-x pt-32 pb-14 md:pt-44 md:pb-20">
      <div className={cn("animate-fade-up", align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-4xl")}>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display mt-4 text-[clamp(3rem,8vw,6.5rem)]">{title}</h1>
        {lead && <p className="mt-6 max-w-2xl text-lg text-muted md:text-xl">{lead}</p>}
        {children}
      </div>
    </section>
  );
}
