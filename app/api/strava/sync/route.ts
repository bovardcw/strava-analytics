import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { createClient } from "@supabase/supabase-js";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

const STRAVA_ACTIVITIES_URL =
  "https://www.strava.com/api/v3/athlete/activities";
const PER_PAGE = 200;

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface StravaActivity {
  id: number;
  name: string;
  type: string;
  distance: number;
  moving_time: number;
  elapsed_time: number;
  total_elevation_gain: number;
  start_date: string;
  average_speed: number;
  average_heartrate?: number;
  average_watts?: number;
  map?: { summary_polyline?: string };
}

export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { accessToken, stravaId } = session;

  let page = 1;
  let totalSynced = 0;

  while (true) {
    // --- Fetch one page from Strava ---
    const url = new URL(STRAVA_ACTIVITIES_URL);
    url.searchParams.set("per_page", String(PER_PAGE));
    url.searchParams.set("page", String(page));

    const stravaRes = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
      // Disable Next.js fetch caching so every call hits Strava live
      cache: "no-store",
    });

    if (!stravaRes.ok) {
      const body = await stravaRes.text();
      console.error(`Strava API error on page ${page}:`, body);
      return NextResponse.json(
        { error: "Strava API request failed", details: body },
        { status: stravaRes.status }
      );
    }

    const activities: StravaActivity[] = await stravaRes.json();

    if (activities.length === 0) break;

    // --- Map to DB rows ---
    const rows = activities.map((a) => ({
      strava_activity_id: String(a.id),
      athlete_id: stravaId,
      name: a.name,
      type: a.type,
      distance: a.distance,
      moving_time: a.moving_time,
      elapsed_time: a.elapsed_time,
      total_elevation_gain: a.total_elevation_gain,
      start_date: a.start_date,
      average_speed: a.average_speed,
      average_heartrate: a.average_heartrate ?? null,
      average_watts: a.average_watts ?? null,
      map_polyline: a.map?.summary_polyline ?? null,
    }));

    // --- Upsert the page into Supabase ---
    const { error } = await supabase
      .from("activities")
      .upsert(rows, { onConflict: "strava_activity_id" });

    if (error) {
      console.error(`Supabase upsert error on page ${page}:`, error.message);
      return NextResponse.json(
        { error: "Failed to store activities", details: error.message },
        { status: 500 }
      );
    }

    totalSynced += activities.length;

    // Strava returns fewer than PER_PAGE items on the last page
    if (activities.length < PER_PAGE) break;

    page++;
  }

  return NextResponse.json({ synced: totalSynced });
}
