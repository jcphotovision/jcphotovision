import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowUp, Copy, Eye, Pause, Play, Plus } from "lucide-react";
import { ActionForm, ConfirmSubmitButton, SubmitButton } from "@/components/admin/action-form";
import { ImageUrlField } from "@/components/admin/image-url-field";
import { Badge, Card, Field, PageHeader, Toggle } from "@/components/admin/ui";
import { WeeklyHoursFields } from "@/components/admin/weekly-hours";
import { SERVICE_MODE, SERVICE_STATUS, durationText, resolveDeposit, saleIsLive } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { depositLabel } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";
import { deleteService, duplicatePackage, duplicateService, movePackage, saveService, saveServiceHours, setServiceStatus, togglePackage } from "../actions";

export const metadata: Metadata = { title: "Edit service" };

export default async function EditServicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isNew = id === "new";
  const [settings, service, addOns, questionnaires, templates, studioHours] = await Promise.all([
    getSettings(),
    isNew
      ? null
      : prisma.serviceCategory.findUnique({
          where: { id },
          include: {
            packages: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], include: { _count: { select: { bookings: true } } } },
            addOns: { select: { id: true } },
            questionnaires: { select: { id: true } },
            availability: true,
            _count: { select: { bookings: true } },
          },
        }),
    prisma.addOn.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.questionnaire.findMany({ orderBy: { name: "asc" } }),
    prisma.contractTemplate.findMany({ orderBy: [{ isDefault: "desc" }, { name: "asc" }] }),
    prisma.availabilityRule.findMany({ where: { serviceId: null, isActive: true } }),
  ]);
  if (!isNew && !service) notFound();
  const fmt = (c: number) => formatMoney(c, settings.currency);
  const linkedAddOns = new Set(service?.addOns.map((a) => a.id) ?? []);
  const linkedForms = new Set(service?.questionnaires.map((q) => q.id) ?? []);
  const now = new Date();

  return (
    <>
      <PageHeader
        back={{ href: "/admin/services", label: "Services" }}
        title={isNew ? "New service" : service!.name}
        description={service ? <Badge tone={service.status === "PUBLISHED" ? "success" : service.status === "DRAFT" ? "warning" : "neutral"}>{SERVICE_STATUS[service.status].label}</Badge> : undefined}
        actions={
          service && (
            <>
              <Link href={`/services/${service.slug}?preview=1`} target="_blank" className="btn btn-outline btn-sm">
                <Eye className="h-4 w-4" /> Preview
              </Link>
              <form action={duplicateService.bind(null, service.id)}>
                <button className="btn btn-outline btn-sm">
                  <Copy className="h-4 w-4" /> Duplicate
                </button>
              </form>
              {service.status === "DRAFT" && (
                <form action={setServiceStatus.bind(null, service.id, "PUBLISHED")}>
                  <button className="btn btn-primary btn-sm">Publish</button>
                </form>
              )}
            </>
          )
        }
      />

      <div className={cn("grid gap-6", service && "xl:grid-cols-[1.25fr_1fr]")}>
        <ActionForm action={saveService} className="space-y-6">
          {service && <input type="hidden" name="id" value={service.id} />}

          <Card title="Listing">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Service name" className="sm:col-span-2">
                <input name="name" className="field" defaultValue={service?.name} required placeholder="e.g. Studio Sessions" />
              </Field>
              <Field label="Short line" hint="Shown under the name on the home page" className="sm:col-span-2">
                <input name="tagline" className="field" defaultValue={service?.tagline ?? ""} />
              </Field>
              <Field label="Description" className="sm:col-span-2">
                <textarea name="description" className="field" rows={4} defaultValue={service?.description ?? ""} placeholder="Who is this session for?" />
              </Field>
              <div className="sm:col-span-2">
                <ImageUrlField name="coverImage" label="Cover image" defaultValue={service?.coverImage} />
              </div>
              <Field label="URL slug" hint="/services/your-slug — leave blank to generate from the name" className="sm:col-span-2">
                <input name="slug" className="field" defaultValue={service?.slug ?? ""} />
              </Field>
            </div>
          </Card>

          <Card title="Visibility">
            <RadioCards name="status" defaultValue={service?.status ?? "DRAFT"} options={Object.entries(SERVICE_STATUS).map(([value, o]) => ({ value, ...o }))} />
          </Card>

          <Card title="How clients book">
            <p className="field-label">Offering</p>
            <RadioCards name="mode" defaultValue={service?.mode ?? "BOOKABLE"} options={Object.entries(SERVICE_MODE).map(([value, o]) => ({ value, ...o }))} />
            <p className="field-label mt-6">Confirmation</p>
            <RadioCards
              name="bookingMode"
              defaultValue={service?.bookingMode ?? "INSTANT"}
              options={[
                { value: "INSTANT", label: "Instant booking", hint: "Clients pay the deposit and are confirmed straight away" },
                { value: "APPROVAL", label: "Manual approval", hint: "Clients send a request; you approve it, then they pay the deposit" },
              ]}
            />
            <p className="mt-2 text-[12px] text-faint">Individual packages can override this.</p>
            <p className="field-label mt-6">Request forms on this service</p>
            <div className="space-y-3">
              <Toggle name="allowQuoteRequests" label="Custom quote requests" hint="e.g. weddings that need tailored pricing" defaultChecked={service?.allowQuoteRequests ?? false} />
              <Toggle name="allowConsultationRequests" label="Consultation requests" defaultChecked={service?.allowConsultationRequests ?? false} />
              <Toggle name="allowCollaborationRequests" label="Collaboration requests" hint="Reviewed by you; approve with custom collaboration pricing" defaultChecked={service?.allowCollaborationRequests ?? false} />
            </div>
          </Card>

          <Card title="Contract & questionnaires">
            <Field label="Contract clients sign" hint="Packages can use a different one">
              <select name="contractTemplateId" className="field" defaultValue={service?.contractTemplateId ?? ""}>
                <option value="">Studio default agreement</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                    {t.isDefault ? " (default)" : ""}
                  </option>
                ))}
              </select>
            </Field>
            <p className="field-label mt-6">Questionnaires for every package</p>
            {questionnaires.length === 0 ? (
              <p className="text-[14px] text-muted">
                No questionnaires yet — <Link href="/admin/questionnaires/new" className="underline underline-offset-2">create one</Link>.
              </p>
            ) : (
              <CheckList name="questionnaireIds" items={questionnaires.map((q) => ({ id: q.id, label: q.name, muted: !q.isActive }))} checked={linkedForms} />
            )}
          </Card>

          <Card title="Add-ons for every package">
            {addOns.length === 0 ? (
              <p className="text-[14px] text-muted">No add-ons yet.</p>
            ) : (
              <CheckList name="addOnIds" items={addOns.map((a) => ({ id: a.id, label: a.name, meta: fmt(a.price), muted: !a.isActive }))} checked={linkedAddOns} />
            )}
            <p className="mt-3 text-[12px] text-faint">You can also add extras to a single package from its own page.</p>
          </Card>

          <SubmitButton>{isNew ? "Create service" : "Save service"}</SubmitButton>
        </ActionForm>

        {service && (
          <div className="space-y-6">
            <Card
              title={`Packages (${service.packages.length})`}
              padded={false}
              action={
                service.mode === "BOOKABLE" && (
                  <Link href={`/admin/services/packages/new?service=${service.id}`} className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-ink">
                    <Plus className="h-3.5 w-3.5" /> Add package
                  </Link>
                )
              }
            >
              {service.mode !== "BOOKABLE" && <p className="mx-6 mt-4 rounded-xl bg-mist px-4 py-3 text-[13px] text-muted">This service is {SERVICE_MODE[service.mode].label.toLowerCase()}, so its packages are not shown to clients.</p>}
              {service.packages.length === 0 ? (
                <p className="px-6 py-6 text-[14px] text-muted">No packages yet.</p>
              ) : (
                <ul className="divide-y divide-hairline">
                  {service.packages.map((p, i) => {
                    const sale = saleIsLive(p, now);
                    return (
                      <li key={p.id} className={cn("flex items-center gap-2 px-4 py-3 md:px-5", !p.isActive && "bg-mist/50")}>
                        <div className="flex flex-col">
                          <form action={movePackage.bind(null, p.id, "up")}>
                            <button disabled={i === 0} className="flex h-6 w-6 items-center justify-center rounded-full text-faint hover:bg-mist hover:text-ink disabled:opacity-30" aria-label={`Move ${p.name} up`}>
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                          </form>
                          <form action={movePackage.bind(null, p.id, "down")}>
                            <button disabled={i === service.packages.length - 1} className="flex h-6 w-6 items-center justify-center rounded-full text-faint hover:bg-mist hover:text-ink disabled:opacity-30" aria-label={`Move ${p.name} down`}>
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                          </form>
                        </div>
                        <Link href={`/admin/services/packages/${p.id}`} className="min-w-0 flex-1 rounded-lg px-2 py-1 hover:bg-mist/70">
                          <p className="flex flex-wrap items-center gap-2 text-[15px] font-medium">
                            {p.name}
                            {!p.isActive && <Badge>Paused</Badge>}
                            {sale && <Badge tone="gold">{p.saleLabel || "Promotion"}</Badge>}
                          </p>
                          <p className="mt-0.5 text-[13px] text-muted">
                            {fmt(sale ? p.salePrice! : p.price)} · {durationText(p)} · {depositLabel(resolveDeposit(p, settings), fmt)}
                          </p>
                        </Link>
                        <form action={togglePackage.bind(null, p.id)}>
                          <button className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-mist hover:text-ink" title={p.isActive ? "Pause (temporarily unavailable)" : "Make available again"} aria-label={p.isActive ? `Pause ${p.name}` : `Resume ${p.name}`}>
                            {p.isActive ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                          </button>
                        </form>
                        <form action={duplicatePackage.bind(null, p.id)}>
                          <button className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-mist hover:text-ink" title="Duplicate" aria-label={`Duplicate ${p.name}`}>
                            <Copy className="h-4 w-4" />
                          </button>
                        </form>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            <Card title="Availability" className="scroll-mt-24" >
              <div id="availability" className="scroll-mt-24" />
              <ActionForm action={saveServiceHours}>
                <input type="hidden" name="serviceId" value={service.id} />
                <Toggle name="customAvailability" label="Use its own weekly hours" hint="Otherwise the studio hours apply. Bookings from every service share one calendar." defaultChecked={service.customAvailability} />
                <div className="mt-3">
                  <WeeklyHoursFields rules={service.availability.length ? service.availability : studioHours} />
                </div>
                <SubmitButton className="btn-sm mt-4">Save hours</SubmitButton>
              </ActionForm>
              <p className="mt-3 text-[12px] text-faint">
                Days off, notice period and buffers are shared — see <Link href="/admin/availability" className="underline underline-offset-2">Availability</Link>.
              </p>
            </Card>

            <Card title="Archive or delete">
              <div className="flex flex-wrap gap-3">
                {service.status !== "ARCHIVED" ? (
                  <form action={setServiceStatus.bind(null, service.id, "ARCHIVED")}>
                    <button className="btn btn-outline btn-sm">Archive service</button>
                  </form>
                ) : (
                  <form action={setServiceStatus.bind(null, service.id, "DRAFT")}>
                    <button className="btn btn-outline btn-sm">Restore as draft</button>
                  </form>
                )}
                <form action={deleteService.bind(null, service.id)}>
                  <ConfirmSubmitButton
                    className="btn btn-outline btn-sm text-danger"
                    message={
                      service._count.bookings > 0 || service.packages.some((p) => p._count.bookings > 0)
                        ? `“${service.name}” has bookings, so it will be archived instead of deleted.`
                        : `Delete “${service.name}” and its ${service.packages.length} package(s)? This can't be undone.`
                    }
                  >
                    Delete
                  </ConfirmSubmitButton>
                </form>
              </div>
              <p className="mt-3 text-[12px] text-faint">Archived services disappear from the website but keep their booking history.</p>
            </Card>
          </div>
        )}
      </div>
    </>
  );
}

function RadioCards({ name, defaultValue, options }: { name: string; defaultValue: string; options: { value: string; label: string; hint: string }[] }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map((o) => (
        <label key={o.value} className="flex cursor-pointer gap-3 rounded-xl px-3.5 py-3 ring-1 ring-hairline transition-colors hover:bg-mist/60 has-[:checked]:bg-mist has-[:checked]:ring-ink">
          <input type="radio" name={name} value={o.value} defaultChecked={o.value === defaultValue} className="mt-1 h-4 w-4 accent-ink" />
          <span>
            <span className="block text-[14px] font-medium">{o.label}</span>
            <span className="block text-[12px] text-muted">{o.hint}</span>
          </span>
        </label>
      ))}
    </div>
  );
}

function CheckList({ name, items, checked }: { name: string; items: { id: string; label: string; meta?: string; muted?: boolean }[]; checked: Set<string> }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {items.map((i) => (
        <label key={i.id} className={cn("flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ring-1 ring-hairline hover:bg-mist/60", i.muted && "opacity-60")}>
          <input type="checkbox" name={name} value={i.id} defaultChecked={checked.has(i.id)} className="h-4 w-4 accent-ink" />
          <span className="flex-1 text-[14px]">
            {i.label}
            {i.muted && <span className="ml-1.5 text-[12px] text-faint">(inactive)</span>}
          </span>
          {i.meta && <span className="text-[13px] text-muted">{i.meta}</span>}
        </label>
      ))}
    </div>
  );
}
