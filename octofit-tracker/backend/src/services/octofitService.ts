import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

function serviceError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) {
    throw serviceError(400, 'Activity must be an object');
  }

  const { userId, teamId, type, minutes } = input;
  if (
    typeof userId !== 'string' ||
    !mongoose.isObjectIdOrHexString(userId) ||
    typeof teamId !== 'string' ||
    !mongoose.isObjectIdOrHexString(teamId)
  ) {
    throw serviceError(400, 'Activity must include valid userId and teamId values');
  }
  if (typeof type !== 'string' || type.trim().length === 0 || typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw serviceError(400, 'Activity must include a type and positive minutes');
  }

  const [userExists, teamExists] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!userExists) {
    throw serviceError(404, 'User not found');
  }
  if (!teamExists) {
    throw serviceError(404, 'Team not found');
  }

  return Activity.create({
    user: userId,
    team: teamId,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) {
    throw serviceError(400, 'Team must be an object');
  }

  const { name, mascot } = input;
  if (typeof name !== 'string' || name.trim().length === 0 || typeof mascot !== 'string' || mascot.trim().length === 0) {
    throw serviceError(400, 'Team must include a name and mascot');
  }

  const members: string[] = [];
  if (input.members !== undefined) {
    if (
      !Array.isArray(input.members) ||
      input.members.some((memberId: unknown) => typeof memberId !== 'string' || !mongoose.isObjectIdOrHexString(memberId))
    ) {
      throw serviceError(400, 'Team members must be valid user IDs');
    }
    members.push(...input.members);
  }

  return Team.create({ name, mascot, members });
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const pointsByTeam = new Map(totals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));
  const teams = await Team.find().lean();

  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: pointsByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((team, index) => ({ ...team, rank: index + 1 }));
}

function normalizeFocus(focus: string) {
  return focus.trim().toLowerCase();
}

function focusForActivity(type: string) {
  const normalizedType = normalizeFocus(type);
  return ['run', 'walk', 'cycle'].includes(normalizedType) ? 'endurance' : normalizedType;
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw serviceError(404, 'User not found');
  }

  const [recentActivities, workouts] = await Promise.all([
    Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(5).lean(),
    Workout.find().lean(),
  ]);
  const goal = normalizeFocus(user.fitnessGoal);

  return workouts
    .map((workout) => {
      const focus = normalizeFocus(workout.focus);
      const matchingActivity = recentActivities.find((activity) => focusForActivity(activity.type) === focus);
      const matchesGoal = focus === goal;
      return {
        ...workout,
        reason: matchesGoal
          ? `Recommended for your ${user.fitnessGoal} goal.`
          : matchingActivity
            ? `Recommended based on your recent ${matchingActivity.type} activity.`
            : `Suggested to support your ${user.fitnessGoal} goal.`,
        score: matchesGoal ? 2 : matchingActivity ? 1 : 0,
      };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .map(({ score: _score, ...workout }) => workout);
}

export { User };
