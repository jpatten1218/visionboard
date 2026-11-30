import { ConfirmButton } from "@/components/confirm-button";
import { Field, PRIMARY_BUTTON } from "@/components/fields";
import { Screen, Section } from "@/components/screen";
import { Sheet } from "@/components/sheet";
import { StravaSettings } from "@/components/strava-settings";
import {
  addCategory,
  createGoal,
  deleteCategory,
  deleteGoal,
  renameCategory,
  updateGoal,
} from "@/lib/actions";
import { areaIcon } from "@/lib/area-icon";
import { categoryColor } from "@/lib/category-color";
import { getTimezone } from "@/lib/dates";
import {
  getCategories,
  getHabits,
  getStravaBoard,
  getToday,
  getUniversalGoals,
} from "@/lib/queries";

/**
 * The slow-moving parts: the directions everything else serves, the areas of
 * life the board is sorted into, and what feeds it automatically.
 */
export default async function CompassPage({ searchParams }: PageProps<"/compass">) {
  const params = await searchParams;
  const timeZone = await getTimezone();
  const [universal, categories, { atomic }, habits, strava] = await Promise.all([
    getUniversalGoals(),
    getCategories(),
    getToday(timeZone),
    getHabits(timeZone),
    getStravaBoard(),
  ]);

  return (
    <Screen
      title="Compass"
      quote="Directions, not checkboxes. You don't finish these — you live them."
      back={{ href: "/more", label: "More" }}
    >
      <ul className="card divide-y divide-hairline overflow-hidden">
        {universal.map((goal) => (
          <li key={goal.id}>
            <Sheet
              title="Direction"
              triggerClassName="pressable flex min-h-16 w-full items-center gap-3 px-4 py-3.5 text-left"
              trigger={
                <>
                  <span
                    aria-hidden
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent"
                  >
                    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor">
                      <path d="M12 2c.5 4.500 2.900 7 7.500 8-4.600 1-7 3.500-7.500 8-.500-4.500-2.900-7-7.500-8 4.600-1 7-3.500 7.500-8z" />
                    </svg>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[17px] font-semibold leading-snug text-pretty">
                      {goal.title}
                    </span>
                    {goal.detail ? (
                      <span className="mt-0.5 block text-sm text-muted text-pretty">
                        {goal.detail}
                      </span>
                    ) : null}
                  </span>
                </>
              }
            >
              <form action={updateGoal} className="space-y-3">
                <input type="hidden" name="id" value={goal.id} />
                <Field name="title" label="Direction" defaultValue={goal.title} required />
                <Field
                  name="detail"
                  label="What it looks like when you're living it"
                  defaultValue={goal.detail ?? ""}
                />
                <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
                  Save
                </button>
              </form>
              <form action={deleteGoal.bind(null, goal.id)} className="mt-3 pb-2 text-center">
                <ConfirmButton
                  data-sheet-close
                  className="pressable min-h-11 px-3 text-[15px] font-medium text-danger"
                >
                  Remove this direction
                </ConfirmButton>
              </form>
            </Sheet>
          </li>
        ))}
        <li>
          <QuickAdd
            action={createGoal}
            name="title"
            placeholder="Add a direction"
            label="Add a direction"
          >
            <input type="hidden" name="tier" value="universal" />
          </QuickAdd>
        </li>
      </ul>

      <Section title="Life areas" aside={`${categories.length}`}>
        <ul className="card divide-y divide-hairline overflow-hidden">
          {categories.map((category) => (
            <li key={category.id}>
              <Sheet
                title="Life area"
                triggerClassName="pressable flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left"
                trigger={
                  <>
                    <span
                      aria-hidden
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white"
                      style={{
                        background: `linear-gradient(135deg, ${categoryColor(category.color_slot)}, var(--cat-${category.color_slot}-b))`,
                      }}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="h-5 w-5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d={areaIcon(category.name)} />
                      </svg>
                    </span>
                    <span className="min-w-0 flex-1 text-[17px] font-medium">{category.name}</span>
                  </>
                }
              >
                <form action={renameCategory.bind(null, category.id)} className="space-y-3">
                  <Field name="name" label="Name" defaultValue={category.name} required />
                  <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
                    Save
                  </button>
                </form>
                <form
                  action={deleteCategory.bind(null, category.id)}
                  className="mt-3 pb-2 text-center"
                >
                  <ConfirmButton
                    data-sheet-close
                    className="pressable min-h-11 px-3 text-[15px] font-medium text-danger"
                  >
                    Remove — its goals stay, without the label
                  </ConfirmButton>
                </form>
              </Sheet>
            </li>
          ))}
          <li>
            <QuickAdd
              action={addCategory}
              name="name"
              placeholder="Add a life area"
              label="Add a life area"
            />
          </li>
        </ul>
      </Section>

      <Section title="Strava">
        <StravaSettings
          board={strava}
          atomic={atomic}
          habits={habits}
          timeZone={timeZone}
          status={typeof params.strava === "string" ? params.strava : undefined}
        />
      </Section>
    </Screen>
  );
}

function QuickAdd({
  action,
  name,
  placeholder,
  label,
  children,
}: {
  action: (formData: FormData) => Promise<void>;
  name: string;
  placeholder: string;
  label: string;
  children?: React.ReactNode;
}) {
  return (
    <form action={action} className="flex items-center gap-2 p-2.5">
      {children}
      <input
        name={name}
        required
        enterKeyHint="done"
        autoComplete="off"
        placeholder={placeholder}
        aria-label={label}
        className="min-h-11 min-w-0 flex-1 rounded-2xl bg-surface-sunk px-4 outline-none placeholder:text-muted focus:ring-2 focus:ring-accent"
      />
      <button
        type="submit"
        aria-label={label}
        className="pressable grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent-soft text-accent"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          aria-hidden
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
    </form>
  );
}
