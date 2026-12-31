// Add a tenant — four steps behind the Tenants page's button, as the Finals 2.8
// boards draw them: Organisation, Plan and access, Admin, Review.
//
// Built from the library's parts: PageBand, Wizard (which puts its steps in the
// band), Field, TextInput, Select, ChoiceCard, Checkbox and ReviewSections.
import type { Ref } from 'react'
import { PageBand } from '../../components/page-header'
import {
  ReviewSection,
  ReviewSections,
  Wizard,
  WizardFieldErrors,
  WizardFields,
  type WizardStep,
} from '../../components/wizard'
import { SPACE_LABEL, SPACE_ORDER, type SpaceId } from '../../fixtures/platform/tenants'
import { Checkbox } from '../../primitives/checkbox'
import { ChoiceCard } from '../../primitives/choice-card'
import { Field, FieldError, FieldLegend, FieldSet } from '../../primitives/field'
import { Select } from '../../primitives/select'
import { TextInput } from '../../primitives/text-input'
import {
  checkTenantStep,
  EMPTY_TENANT,
  TENANT_STEPS,
  tenantFrom,
  withName,
  type TenantDraft,
  type TenantStep,
} from './add-tenant.model'
import { REGIONS, type Org, type Plan, type Region } from './tenants.fixtures'

const PLAN_CHOICES: { value: Plan; description: string }[] = [
  { value: 'Starter', description: 'For a small team.' },
  { value: 'Growth', description: 'For a growing department.' },
  { value: 'Enterprise', description: 'For a whole organisation.' },
]

const SPACE_HELP: Record<SpaceId, string> = {
  chat: 'Ask questions across sources.',
  workflows: 'Build and run automations.',
  insights: 'Scores, feedback and errors.',
  ingestion: 'Add documents and sync sources.',
}

const spaceNames = (spaces: SpaceId[]) =>
  SPACE_ORDER.filter((id) => spaces.includes(id))
    .map((id) => SPACE_LABEL[id])
    .join(', ')

const entered = (value: string) => value.trim() || 'Not entered'

export type AddTenantPageProps = {
  /** The tenants there are, so a name or ID is not taken twice. */
  existing: readonly Org[]
  onCreate: (tenant: Org) => void
  onCancel: () => void
  /** Where the breadcrumbs lead. Without them the trail is plain words. */
  homeHref?: string
  tenantsHref?: string
  /** The title, so the page can give it focus when it opens the wizard. */
  titleRef?: Ref<HTMLSpanElement>
}

export function AddTenantPage({
  existing,
  onCreate,
  onCancel,
  homeHref,
  tenantsHref,
  titleRef,
}: AddTenantPageProps) {
  const check = (step: TenantStep) => (draft: TenantDraft) => {
    const errors = checkTenantStep(step, draft, existing)
    if (Object.keys(errors).length > 0) throw new WizardFieldErrors(errors)
  }

  const steps: WizardStep<TenantDraft>[] = [
    {
      id: 'organisation',
      title: 'Organisation',
      description: 'Name the organisation and choose where its data is kept.',
      summary: (draft) => draft.name.trim() || undefined,
      validate: check('organisation'),
      render: ({ data, setData, errors }) => (
        <WizardFields>
          <Field label="Tenant name" error={errors.name}>
            <TextInput
              value={data.name}
              onChange={(event) => setData(withName(data, event.target.value))}
              autoComplete="off"
            />
          </Field>
          <Field
            label="Tenant ID"
            description="Used in every link to this tenant. It cannot be changed later."
            error={errors.id}
          >
            <TextInput
              value={data.id}
              onChange={(event) => setData({ ...data, id: event.target.value })}
              autoComplete="off"
              spellCheck={false}
            />
          </Field>
          <Field
            label="Email domain"
            description="People with this address can be invited."
            error={errors.domain}
          >
            <TextInput
              value={data.domain}
              onChange={(event) => setData({ ...data, domain: event.target.value })}
              placeholder="example.com"
              autoComplete="off"
              spellCheck={false}
            />
          </Field>
          <Select
            label="Region"
            options={REGIONS.map((region) => ({ value: region, label: region }))}
            value={data.region}
            onValueChange={(region) => setData({ ...data, region: region as Region })}
          />
        </WizardFields>
      ),
    },
    {
      id: 'plan',
      title: 'Plan and access',
      description: 'Choose a plan, the number of seats and what people can use.',
      summary: (draft) => `${draft.plan} · ${draft.seats} seats`,
      validate: check('plan'),
      render: ({ data, setData, errors }) => (
        <WizardFields>
          <FieldSet className="col-span-full">
            <FieldLegend>Plan</FieldLegend>
            <div className="grid gap-3 @2xl:grid-cols-3">
              {PLAN_CHOICES.map(({ value, description }) => (
                <ChoiceCard
                  key={value}
                  type="radio"
                  name="tenant-plan"
                  label={value}
                  description={description}
                  checked={data.plan === value}
                  onChange={() => setData((draft) => ({ ...draft, plan: value }))}
                />
              ))}
            </div>
          </FieldSet>
          <Field label="Seats" description="How many people can sign in." error={errors.seats}>
            <TextInput
              value={data.seats}
              onChange={(event) => setData({ ...data, seats: event.target.value })}
              inputMode="numeric"
              autoComplete="off"
            />
          </Field>
          <FieldSet className="col-span-full">
            <FieldLegend>Spaces</FieldLegend>
            <div className="grid gap-3 @2xl:grid-cols-2">
              {SPACE_ORDER.map((id) => (
                <Checkbox
                  key={id}
                  checked={data.spaces.includes(id)}
                  onChange={(event) => {
                    const on = event.target.checked
                    setData((draft) => ({
                      ...draft,
                      spaces: on
                        ? [...draft.spaces, id]
                        : draft.spaces.filter((space) => space !== id),
                    }))
                  }}
                  aria-invalid={Boolean(errors.spaces)}
                  label={
                    <>
                      <span className="block font-semibold">{SPACE_LABEL[id]}</span>
                      <span className="block text-xs text-ink-soft">{SPACE_HELP[id]}</span>
                    </>
                  }
                />
              ))}
            </div>
            {errors.spaces && <FieldError>{errors.spaces}</FieldError>}
          </FieldSet>
        </WizardFields>
      ),
    },
    {
      id: 'admin',
      title: 'Admin',
      description: 'Name the person who will run this tenant.',
      summary: (draft) => draft.adminName.trim() || undefined,
      validate: check('admin'),
      notices: () => [{ title: 'They are invited by email when you create the tenant.' }],
      render: ({ data, setData, errors }) => (
        <WizardFields>
          <Field label="Full name" error={errors.adminName}>
            <TextInput
              value={data.adminName}
              onChange={(event) => setData({ ...data, adminName: event.target.value })}
              autoComplete="off"
            />
          </Field>
          <Field label="Work email" error={errors.adminEmail}>
            <TextInput
              type="email"
              value={data.adminEmail}
              onChange={(event) => setData({ ...data, adminEmail: event.target.value })}
              autoComplete="off"
            />
          </Field>
        </WizardFields>
      ),
    },
    {
      id: 'review',
      title: 'Review',
      description: 'Check the details, then create the tenant.',
      render: ({ data, goTo }) => (
        <ReviewSections>
          <ReviewSection
            title="Organisation"
            editLabel="Edit organisation"
            onEdit={() => goTo('organisation', { returnTo: 'review' })}
            rows={[
              ['Tenant name', entered(data.name)],
              ['Tenant ID', entered(data.id)],
              ['Email domain', entered(data.domain)],
              ['Region', data.region],
            ]}
          />
          <ReviewSection
            title="Plan and access"
            editLabel="Edit plan and access"
            onEdit={() => goTo('plan', { returnTo: 'review' })}
            rows={[
              ['Plan', data.plan],
              ['Seats', entered(data.seats)],
              ['Spaces', spaceNames(data.spaces) || 'None'],
            ]}
          />
          <ReviewSection
            title="Admin"
            editLabel="Edit admin"
            onEdit={() => goTo('admin', { returnTo: 'review' })}
            rows={[
              ['Full name', entered(data.adminName)],
              ['Work email', entered(data.adminEmail)],
            ]}
          />
        </ReviewSections>
      ),
    },
  ]

  return (
    <PageBand
      title={
        <span ref={titleRef} tabIndex={-1}>
          Add a tenant
        </span>
      }
      description="Set up an organisation, its plan and the person who runs it."
      breadcrumbs={[
        { label: 'Overview', href: homeHref },
        { label: 'Govern' },
        { label: 'Tenant Admin' },
        { label: 'Tenants', href: tenantsHref },
      ]}
    >
      <Wizard<TenantDraft, Org>
        steps={steps}
        stepNavigation="visited"
        initialData={EMPTY_TENANT}
        // Each step checks itself on Next; this catches a step broken and then jumped over.
        validate={(draft) => {
          const wrong = TENANT_STEPS.flatMap((step) =>
            Object.values(checkTenantStep(step, draft, existing)),
          )
          if (wrong.length > 0) throw new Error(wrong[0])
        }}
        onSubmit={async (draft) => tenantFrom(draft)}
        onSuccess={onCreate}
        onCancel={onCancel}
        submitLabel="Create tenant"
        successMessage="Tenant created."
      />
    </PageBand>
  )
}
