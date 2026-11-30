import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { getTimezone } from "@/lib/dates";
import { getJournal, getPyramid, getToday } from "@/lib/queries";
import { FOCUS_CAP, NORTH_STAR_KEY } from "@/lib/workbook";

export const dynamic = "force-dynamic";

/** An iPhone 15's screen, in pixels. Taller and wider phones crop a little. */
const WIDTH = 1179;
const HEIGHT = 2556;

/** The life-area gradients, as the fixed colours an image needs. */
const GRADIENTS: Record<number, [string, string]> = {
  1: ["#2f7bf0", "#5ac8fa"],
  2: ["#f0531c", "#ffb020"],
  3: ["#12a876", "#5fe0a2"],
  4: ["#e09a00", "#ffd84d"],
  5: ["#e2558c", "#ff9a76"],
  6: ["#0f9d58", "#9be15d"],
  7: ["#6a4be8", "#b47cff"],
  8: ["#e0413f", "#ff8a65"],
};

/**
 * Text for the picture: kept to a length that fits, and without emoji —
 * drawing those means fetching a font from elsewhere mid-render, and one
 * failed fetch would cost the whole image.
 */
function fit(text: string, max: number): string {
  const plain = text
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > max ? `${plain.slice(0, max - 1).trimEnd()}…` : plain;
}

/**
 * The board as a picture, sized for a lock screen.
 *
 * The method this app is built on argues for daily contact with the life
 * you are building "without needing another app". An installed web app
 * cannot put a widget on the home screen, so this is the answer it can give:
 * the North Star, the goals in focus with their numbers, and the floor, on
 * the one screen that is looked at a hundred times a day.
 *
 * The top third is left clear for the clock and the bottom for the two
 * buttons iOS puts there.
 */
export async function GET() {
  const timeZone = await getTimezone();
  const [focus, journal, today] = await Promise.all([
    getPyramid(timeZone),
    getJournal(),
    getToday(timeZone),
  ]);
  const [semiBold, bold] = await Promise.all([
    readFile(join(process.cwd(), "assets/fonts/Outfit-SemiBold.ttf")),
    readFile(join(process.cwd(), "assets/fonts/Outfit-Bold.ttf")),
  ]);
  const northStar = fit(journal.get(NORTH_STAR_KEY) ?? "", 120);
  // Everything in focus is on the picture, even when that is one more than
  // the cap; the cards get shorter rather than a goal going missing.
  const goals = focus.slice(0, FOCUS_CAP + 1);
  const cardHeight = goals.length > FOCUS_CAP ? 250 : 330;
  const floor = today.atomic.slice(0, 5);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        padding: "0 72px 300px",
        fontFamily: "Outfit",
        backgroundColor: "#0b0b10",
        backgroundImage:
          "radial-gradient(circle at 15% 0%, rgba(255,107,53,0.30), rgba(11,11,16,0) 55%)",
        color: "#f5f4f8",
      }}
    >
      {northStar ? (
        <div
          style={{
            display: "flex",
            fontSize: 62,
            fontWeight: 700,
            lineHeight: 1.18,
            letterSpacing: -1,
            marginBottom: 56,
          }}
        >
          {northStar}
        </div>
      ) : null}

      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        {goals.map((goal) => {
          const [from, to] = GRADIENTS[goal.category?.color_slot ?? 0] ?? ["#4b4a5c", "#8a889c"];
          const steps = goal.children.length;
          const done = goal.children.filter((step) => step.status === "done").length;
          const progress = goal.measure
            ? {
                text: `${goal.measure.value} / ${goal.measure.target} ${goal.measure.label}`,
                fraction: goal.measure.fraction,
              }
            : steps > 0
              ? { text: `${done} / ${steps} steps`, fraction: done / steps }
              : null;
          return (
            <div
              key={goal.id}
              style={{
                display: "flex",
                position: "relative",
                height: cardHeight,
                borderRadius: 56,
                overflow: "hidden",
                backgroundImage: `linear-gradient(135deg, ${from}, ${to})`,
              }}
            >
              {goal.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={goal.imageUrl}
                  alt=""
                  width={WIDTH - 144}
                  height={cardHeight}
                  style={{ position: "absolute", top: 0, left: 0, objectFit: "cover" }}
                />
              ) : null}
              <div
                style={{
                  // Each edge named: the renderer does not read `inset`, and
                  // without the scrim white type sits straight on the photo.
                  position: "absolute",
                  top: 0,
                  right: 0,
                  bottom: 0,
                  left: 0,
                  display: "flex",
                  backgroundImage: goal.imageUrl
                    ? "linear-gradient(180deg, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.45) 45%, rgba(0,0,0,0.85) 100%)"
                    : "linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(0,0,0,0.5) 100%)",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  left: 44,
                  right: 44,
                  bottom: 38,
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    fontSize: goal.title.length > 26 ? 46 : 58,
                    fontWeight: 700,
                    lineHeight: 1.1,
                  }}
                >
                  {fit(goal.title, 52)}
                </div>
                {progress ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 20 }}>
                    <div
                      style={{
                        display: "flex",
                        flex: 1,
                        height: 12,
                        borderRadius: 6,
                        backgroundColor: "rgba(255,255,255,0.28)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          width: `${Math.max(2, progress.fraction * 100)}%`,
                          height: 12,
                          borderRadius: 6,
                          backgroundColor: "#ffffff",
                        }}
                      />
                    </div>
                    <div style={{ display: "flex", fontSize: 34, fontWeight: 600 }}>
                      {progress.text}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {floor.length > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", marginTop: 56 }}>
          <div
            style={{
              display: "flex",
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: 5,
              color: "#ff6b35",
            }}
          >
            THE FLOOR
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 20 }}>
            {floor.map((item) => (
              <div
                key={item.id}
                style={{
                  display: "flex",
                  padding: "16px 30px",
                  borderRadius: 40,
                  backgroundColor: "rgba(255,255,255,0.10)",
                  fontSize: 36,
                  fontWeight: 600,
                }}
              >
                {fit(item.title, 28)}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>,
    {
      width: WIDTH,
      height: HEIGHT,
      fonts: [
        { name: "Outfit", data: semiBold, weight: 600, style: "normal" },
        { name: "Outfit", data: bold, weight: 700, style: "normal" },
      ],
      headers: {
        // The board changes; the picture of it should not be served stale.
        "Cache-Control": "no-store",
        "Content-Disposition": 'inline; filename="vision-board.png"',
      },
    },
  );
}
