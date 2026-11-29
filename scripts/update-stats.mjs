import { writeFileSync } from "node:fs";
import { join } from "node:path";

const user = process.env.GITHUB_STATS_USER || "Chengeat";
const token = process.env.GITHUB_TOKEN || "";
const api = "https://api.github.com";

const headers = {
  Accept: "application/vnd.github+json",
  "User-Agent": "chengeat-profile-stats",
};
if (token) headers.Authorization = `Bearer ${token}`;

async function getJson(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} - ${url}`);
  return res.json();
}

const profile = await getJson(`${api}/users/${user}`);

const repos = [];
for (let page = 1; ; page += 1) {
  const batch = await getJson(`${api}/users/${user}/repos?per_page=100&page=${page}`);
  repos.push(...batch);
  if (batch.length < 100) break;
}

const owned = repos.filter(
  (repo) => !repo.fork && repo.owner.login.toLowerCase() === user.toLowerCase(),
);
const stats = {
  publicRepos: profile.public_repos,
  stars: owned.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0),
  followers: profile.followers,
  forks: owned.reduce((sum, repo) => sum + (repo.forks_count || 0), 0),
  date: new Date().toISOString().slice(0, 10),
};

const FONT =
  "-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif";
const COLUMNS = [112, 336, 560, 784];

const COPY = {
  en: {
    file: "stats.svg",
    title: `${user} GitHub public activity`,
    desc: "Public repositories, stars on owned non-fork repositories, followers and forks received. No private activity.",
    eyebrow: "A LITTLE EDIT, A LITTLE CODE",
    eyebrowSpacing: 2.2,
    labels: ["PUBLIC REPOS", "STARS EARNED", "FOLLOWERS", "FORKS RECEIVED"],
    labelSpacing: 1.5,
    footer: "Public GitHub API · Daily refresh · No private activity",
  },
  zh: {
    file: "stats.zh.svg",
    title: `${user} GitHub 公开活动`,
    desc: "公开仓库、原创仓库获得的 Star、关注者与收到的 Fork，不含私有活动。",
    eyebrow: "一点剪辑，一点代码",
    eyebrowSpacing: 2,
    labels: ["公开仓库", "获得 Star", "关注者", "收到 Fork"],
    labelSpacing: 1.2,
    footer: "GitHub 公开 API · 每日刷新 · 不含私有活动",
  },
};

function render(lang) {
  const copy = COPY[lang];
  const values = [stats.publicRepos, stats.stars, stats.followers, stats.forks];
  const metrics = values
    .map(
      (value, index) => `
      <text x="${COLUMNS[index]}" y="108" fill="url(#accent)" font-size="36" font-weight="700">${value}</text>
      <text x="${COLUMNS[index]}" y="137" fill="#8e8e9c" font-size="10" letter-spacing="${copy.labelSpacing}">${copy.labels[index]}</text>`,
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="190" viewBox="0 0 900 190" role="img" aria-labelledby="title desc">
  <title id="title">${copy.title}</title>
  <desc id="desc">${copy.desc}</desc>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#ffffff"/>
      <stop offset=".6" stop-color="#f9f9fd"/>
      <stop offset="1" stop-color="#f1f3fb"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#8b7cf6"/>
      <stop offset="1" stop-color="#5bb8f5"/>
    </linearGradient>
    <radialGradient id="blob" cx=".5" cy=".5" r=".5">
      <stop stop-color="#b9a8ff" stop-opacity=".18"/>
      <stop offset="1" stop-color="#b9a8ff" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect x="1" y="1" width="898" height="188" rx="18" fill="url(#bg)" stroke="#e6e6ef"/>
  <circle cx="770" cy="24" r="170" fill="url(#blob)"/>

  <g font-family="${FONT}">
    <text x="30" y="34" fill="#8e8e9c" font-size="12" letter-spacing="${copy.eyebrowSpacing}">${copy.eyebrow}</text>
    <text x="870" y="34" fill="#b0b0bd" font-size="11" text-anchor="end">${stats.date} UTC</text>

    <path d="M225 66v80m224-80v80m224-80v80" stroke="#ededf5"/>

    <g text-anchor="middle">${metrics}
    </g>

    <text x="30" y="172" fill="#b0b0bd" font-size="10">${copy.footer}</text>
  </g>
</svg>
`;
}

for (const lang of Object.keys(COPY)) {
  const copy = COPY[lang];
  writeFileSync(join(process.cwd(), "assets", copy.file), render(lang), "utf8");
  console.log(`Updated assets/${copy.file}`);
}

console.log(
  `${user}: ${stats.publicRepos} public repos, ${stats.stars} stars, ${stats.followers} followers, ${stats.forks} forks (${stats.date})`,
);
