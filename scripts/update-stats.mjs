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
  "-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Hiragino Sans GB','Hiragino Kaku Gothic ProN','Yu Gothic','Meiryo','Apple SD Gothic Neo','Malgun Gothic','Microsoft YaHei',sans-serif";
const COLUMNS = [112, 336, 560, 784];

const THEMES = {
  light: {
    bg: ["#ffffff", "#f9f9fd", "#f1f3fb"],
    stroke: "#e6e6ef",
    blob: "#b9a8ff",
    blobOpacity: ".18",
    accent: ["#6b5ce7", "#3aa0f0"],
    eyebrow: "#8e8e9c",
    date: "#b0b0bd",
    divider: "#ededf5",
    label: "#8e8e9c",
    footer: "#b0b0bd",
  },
  dark: {
    bg: ["#141429", "#171733", "#1b1b3d"],
    stroke: "#2a2a4a",
    blob: "#a78bfa",
    blobOpacity: ".16",
    accent: ["#a78bfa", "#67e8f9"],
    eyebrow: "#8f8fa8",
    date: "#6d6d88",
    divider: "#262644",
    label: "#8f8fa8",
    footer: "#6d6d88",
  },
};

const COPY = {
  en: {
    light: "stats.svg",
    dark: "stats-dark.svg",
    title: `${user} GitHub public activity`,
    desc: "Public repositories, stars on owned non-fork repositories, followers and forks received. No private activity.",
    eyebrow: "A LITTLE EDIT, A LITTLE CODE",
    eyebrowSpacing: 2.2,
    labels: ["PUBLIC REPOS", "STARS EARNED", "FOLLOWERS", "FORKS RECEIVED"],
    labelSpacing: 1.5,
    footer: "Public GitHub API · Daily refresh · No private activity",
  },
  zh: {
    light: "stats.zh.svg",
    dark: "stats.zh-dark.svg",
    title: `${user} GitHub 公开活动`,
    desc: "公开仓库、原创仓库获得的 Star、关注者与收到的 Fork，不含私有活动。",
    eyebrow: "一点剪辑，一点代码",
    eyebrowSpacing: 2,
    labels: ["公开仓库", "获得 Star", "关注者", "收到 Fork"],
    labelSpacing: 1.2,
    footer: "GitHub 公开 API · 每日刷新 · 不含私有活动",
  },
  hant: {
    light: "stats.hant.svg",
    dark: "stats.hant-dark.svg",
    title: `${user} GitHub 公開活動`,
    desc: "公開儲存庫、原創儲存庫獲得的 Star、追蹤者與收到的 Fork，不含私有活動。",
    eyebrow: "一點剪輯，一點程式",
    eyebrowSpacing: 2,
    labels: ["公開儲存庫", "獲得 Star", "追蹤者", "收到 Fork"],
    labelSpacing: 1.2,
    footer: "GitHub 公開 API · 每日更新 · 不含私有活動",
  },
  ja: {
    light: "stats.ja.svg",
    dark: "stats.ja-dark.svg",
    title: `${user} の GitHub 公開アクティビティ`,
    desc: "公開リポジトリ、所有する非フォークリポジトリのスター、フォロワー、受け取ったフォーク。プライベートな活動は含みません。",
    eyebrow: "少しの編集、少しのコード",
    eyebrowSpacing: 1.5,
    labels: ["公開リポジトリ", "獲得スター", "フォロワー", "受信フォーク"],
    labelSpacing: 1,
    footer: "GitHub 公開 API · 毎日更新 · プライベート活動なし",
  },
  ko: {
    light: "stats.ko.svg",
    dark: "stats.ko-dark.svg",
    title: `${user}의 GitHub 공개 활동`,
    desc: "공개 저장소, 소유한 포크가 아닌 저장소의 스타, 팔로워, 받은 포크. 비공개 활동은 포함하지 않습니다.",
    eyebrow: "약간의 편집, 약간의 코드",
    eyebrowSpacing: 1.5,
    labels: ["공개 저장소", "받은 스타", "팔로워", "받은 포크"],
    labelSpacing: 1,
    footer: "GitHub 공개 API · 매일 갱신 · 비공개 활동 없음",
  },
};

function render(lang, themeName) {
  const copy = COPY[lang];
  const theme = THEMES[themeName];
  const values = [stats.publicRepos, stats.stars, stats.followers, stats.forks];
  const metrics = values
    .map(
      (value, index) => `
      <text x="${COLUMNS[index]}" y="112" fill="url(#accent)" font-size="40" font-weight="700">${value}</text>
      <text x="${COLUMNS[index]}" y="142" fill="${theme.label}" font-size="10" letter-spacing="${copy.labelSpacing}">${copy.labels[index]}</text>`,
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="190" viewBox="0 0 900 190" role="img" aria-labelledby="title desc">
  <title id="title">${copy.title}</title>
  <desc id="desc">${copy.desc}</desc>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="${theme.bg[0]}"/>
      <stop offset=".6" stop-color="${theme.bg[1]}"/>
      <stop offset="1" stop-color="${theme.bg[2]}"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="${theme.accent[0]}"/>
      <stop offset="1" stop-color="${theme.accent[1]}"/>
    </linearGradient>
    <radialGradient id="blob" cx=".5" cy=".5" r=".5">
      <stop stop-color="${theme.blob}" stop-opacity="${theme.blobOpacity}"/>
      <stop offset="1" stop-color="${theme.blob}" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect x="1" y="1" width="898" height="188" rx="20" fill="url(#bg)" stroke="${theme.stroke}"/>
  <circle cx="770" cy="24" r="170" fill="url(#blob)"/>

  <g font-family="${FONT}">
    <text x="30" y="38" fill="${theme.eyebrow}" font-size="12" letter-spacing="${copy.eyebrowSpacing}">${copy.eyebrow}</text>
    <text x="870" y="38" fill="${theme.date}" font-size="11" text-anchor="end">${stats.date} UTC</text>

    <path d="M224 66v80m224-80v80m224-80v80" stroke="${theme.divider}"/>

    <g text-anchor="middle">${metrics}
    </g>

    <text x="30" y="174" fill="${theme.footer}" font-size="10">${copy.footer}</text>
  </g>
</svg>
`;
}

for (const lang of Object.keys(COPY)) {
  for (const themeName of Object.keys(THEMES)) {
    const file = COPY[lang][themeName];
    writeFileSync(join(process.cwd(), "assets", file), render(lang, themeName), "utf8");
    console.log(`Updated assets/${file}`);
  }
}

console.log(
  `${user}: ${stats.publicRepos} public repos, ${stats.stars} stars, ${stats.followers} followers, ${stats.forks} forks (${stats.date})`,
);
