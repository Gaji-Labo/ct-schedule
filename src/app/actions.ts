"use server";
import { auth } from "@/auth";
import { Holiday } from "@/src/utils/holiday";
import { normalizeSkipReason, Skip } from "@/src/utils/skip";
import { neon } from "@neondatabase/serverless";

function getDataBaseUrl() {
  if (process.env.NODE_ENV === "development") {
    return `${process.env.DATABASE_URL_DEV}`;
  }
  if (process.env.VERCEL_ENV === "preview") {
    return `${process.env.DATABASE_URL}`;
  }
  return `${process.env.DATABASE_URL}`;
}

const sql = neon(getDataBaseUrl());

export type User = {
  id: number;
  slack_user_id: string;
  slack_email?: string;
  slack_display_name?: string;
  slack_image?: string;
  slack_u_channel_id?: string;
  employee_number?: number;
  participate: boolean;
  deleted_at?: Date;
  created_at: Date;
  updated_at: Date;
};

export async function upsertUserFromSlack(slackUser: {
  slack_user_id: string;
  slack_email?: string;
  slack_display_name?: string;
  slack_image?: string;
}): Promise<User> {
  const result = await sql`
    INSERT INTO users (
      slack_user_id, 
      slack_email, 
      slack_display_name, 
      slack_image
    )
    VALUES (
      ${slackUser.slack_user_id},
      ${slackUser.slack_email},
      ${slackUser.slack_display_name},
      ${slackUser.slack_image}
    )
    ON CONFLICT (slack_user_id) 
    DO UPDATE SET
      slack_email = EXCLUDED.slack_email,
      slack_display_name = EXCLUDED.slack_display_name,
      slack_image = EXCLUDED.slack_image,
      updated_at = NOW()
    RETURNING *;
  `;

  return result[0] as User;
}

export async function getUserBySlackId(
  slackUserId: string,
): Promise<User | null> {
  const result = await sql`
    SELECT * FROM public.users
    WHERE slack_user_id = ${slackUserId}
  `;

  if (!result[0]) {
    return null;
  }

  return result[0] as User;
}

export async function setUser(formData: FormData): Promise<User> {
  const displayName = formData.get("displayName");
  const employeeNumber = formData.get("employeeNumber");
  const participate = formData.get("participate") === "on";
  const uChannelId = formData.get("slackUChannelId");

  const session = await auth();
  if (!session?.user.slack_user_id) {
    throw new Error("ログインしてください");
  }
  const slackUserId = session.user.slack_user_id;

  const result = await sql`
    UPDATE users
    SET slack_display_name = ${displayName}, employee_number = ${employeeNumber}, participate = ${participate}, slack_u_channel_id = ${uChannelId}, updated_at = NOW()
    WHERE slack_user_id = ${slackUserId}
    RETURNING *;
  `;

  if (!result[0]) {
    throw new Error(`User not found: ${slackUserId}`);
  }

  return result[0] as User;
}

export async function getUsers(): Promise<User[]> {
  const data = await sql`
    SELECT * FROM public.users
    WHERE deleted_at IS NULL
    ORDER BY employee_number ASC
  `;
  return data as User[];
}

export async function updateUser(
  id: number,
  displayName: string,
  employeeNumber: number,
  participate: boolean,
  uChannelId: string,
) {
  const session = await auth();
  if (!session?.user?.slack_user_id) {
    throw new Error("ログインしてください");
  }

  const currentUser = await getUserBySlackId(session.user.slack_user_id);
  if (!currentUser || currentUser.id !== id) {
    throw new Error("他人のプロフィールは更新できません");
  }
  const result = await sql`
    UPDATE users
    SET slack_display_name = ${displayName}, employee_number = ${employeeNumber}, participate = ${participate}, slack_u_channel_id = ${uChannelId}
    WHERE id = ${id}
    RETURNING *;
  `;

  return result[0];
}

export async function deleteUser(id: number) {
  const result = await sql`
    UPDATE users
    SET deleted_at = NOW(), updated_at = NOW()
    WHERE id = ${id}
    RETURNING slack_display_name;
  `;
  return result[0]?.slack_display_name;
}

export async function getHolidays(): Promise<Holiday[]> {
  const result = await sql`
    SELECT TO_CHAR(date, 'YYYY-MM-DD') as date, name FROM public.holidays
  `;
  return result as Holiday[];
}

export async function saveHolidaysToDB(holidays: Holiday[]): Promise<void> {
  for (const holiday of holidays) {
    await sql`
      INSERT INTO holidays(date, name)
      VALUES(${holiday.date}, ${holiday.name})
      ON CONFLICT(date)
      DO UPDATE SET
        name = EXCLUDED.name,
        updated_at = NOW()
    `;
  }
}

export async function getSkips(): Promise<Skip[]> {
  const result = await sql`
    SELECT TO_CHAR(date, 'YYYY-MM-DD') as date, reason FROM public.ct_skips
  `;
  return result as Skip[];
}

const SKIP_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** date は "yyyy-MM-dd"。すでにスキップしている週なら理由を上書きする */
export async function addSkip(date: string, reason: string): Promise<void> {
  const session = await auth();
  if (!session?.user?.slack_user_id) {
    throw new Error("ログインしてください");
  }
  if (!SKIP_DATE_PATTERN.test(date)) {
    throw new Error(`日付の形式が正しくありません: ${date}`);
  }
  const normalizedReason = normalizeSkipReason(reason);

  await sql`
    INSERT INTO ct_skips(date, reason, created_by)
    VALUES(${date}, ${normalizedReason}, ${session.user.slack_user_id})
    ON CONFLICT(date)
    DO UPDATE SET reason = EXCLUDED.reason
  `;
}

export async function removeSkip(date: string): Promise<void> {
  const session = await auth();
  if (!session?.user?.slack_user_id) {
    throw new Error("ログインしてください");
  }
  await sql`DELETE FROM ct_skips WHERE date = ${date}`;
}
