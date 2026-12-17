// leaderboard — 1:1 with leaderboard_ of gas/Code.gs. Reads users/<id> {nick, xp, games, acc (fraction 0..1 | null), mastered,
// last, created}; salt/hash/fails are never answered. Ties by xp keep the order of registration (the sheet's row order).
const day = v => {
  if (!v) return '';
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  return new Date(v).toISOString().slice(0, 10);
};
async function leaderboard(s) {
  const users = (await s.all('users')).map(([, u]) => u).filter(u => u && u.nick);
  users.sort((a, b) => String(a.created || '') < String(b.created || '') ? -1 : String(a.created || '') > String(b.created || '') ? 1 : 0);
  return users.map(u => ({
    nick: String(u.nick), xp: Number(u.xp) || 0, games: Number(u.games) || 0,
    acc: u.acc == null || u.acc === '' ? null : Math.round(Number(u.acc) * 100), mastered: Number(u.mastered) || 0, last: day(u.last)
  })).sort((a, b) => b.xp - a.xp).slice(0, 100);
}
module.exports = { leaderboard };
