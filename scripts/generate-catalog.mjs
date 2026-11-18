import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { EXTRA_MOVIES } from "./catalog-movies-data.mjs";
import { EXTRA_SERIES } from "./catalog-series-data.mjs";

const ROOT = process.cwd();
const POSTERS_DIR = path.join(ROOT, "public", "images", "posters");
const BACKDROPS_DIR = path.join(ROOT, "public", "images", "backdrops");

fs.mkdirSync(POSTERS_DIR, { recursive: true });
fs.mkdirSync(BACKDROPS_DIR, { recursive: true });

function fixMojibake(str) {
  if (typeof str !== "string") return str;
  return str
    .replaceAll("Ã¢â‚¬â€œ", "–")
    .replaceAll("Ã¢â‚¬â€ ", " — ")
    .replaceAll("Ã¢â‚¬â€", "—")
    .replaceAll("TimothÃƒÂ©e", "Timothée")
    .replaceAll("HÃƒÂ¶ss", "Höß")
    .replaceAll("ChloÃƒÂ©", "Chloé")
    .replaceAll("Ã©", "é")
    .replaceAll("Ã¶", "ö")
    .replaceAll("Ã¼", "ü");
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapText(text, maxChars = 18, maxLines = 3) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > maxChars - 1 ? `${last.slice(0, maxChars - 2)}…` : `${last}…`;
  }
  return lines;
}

const GENRE_PALETTES = {
  "Sci-Fi": ["#0d1526", "#16294a", "#38bdf8", "#818cf8"],
  Action: ["#1a1014", "#3b1721", "#f59e0b", "#fb7185"],
  Crime: ["#121016", "#271b2e", "#e8c98a", "#c084fc"],
  Drama: ["#121118", "#241d29", "#e8c98a", "#d98a9a"],
  Thriller: ["#0d1419", "#172a36", "#5eead4", "#94a3b8"],
  Mystery: ["#11101d", "#211d3a", "#a78bfa", "#e8c98a"],
  Horror: ["#140b0e", "#2d1118", "#f43f5e", "#fda4af"],
  Comedy: ["#171411", "#2e2419", "#fbbf24", "#f472b6"],
  Romance: ["#1a1017", "#36182c", "#f472b6", "#e8c98a"],
  Animation: ["#0f1624", "#1f2a4a", "#60a5fa", "#f472b6"],
  Adventure: ["#0e1917", "#18332d", "#34d399", "#e8c98a"],
  Fantasy: ["#151024", "#2a1b4a", "#c084fc", "#f59e0b"],
  Biography: ["#161310", "#2d241b", "#e8c98a", "#a8a29e"],
  History: ["#18130f", "#332519", "#d4a373", "#e8c98a"],
  War: ["#131412", "#262a22", "#a3b18a", "#e8c98a"],
  Documentary: ["#0f171a", "#1b2e36", "#38bdf8", "#72d6a0"],
  Music: ["#161021", "#2d1a42", "#e879f9", "#e8c98a"],
  Sport: ["#0e1714", "#1a3026", "#4ade80", "#e8c98a"],
  Western: ["#1b130c", "#3a2414", "#f59e0b", "#d97706"],
  Family: ["#121622", "#222d47", "#93c5fd", "#fcd34d"],
};

function getPalette(genres, seed) {
  const primary = genres[0] || "Drama";
  const pal = GENRE_PALETTES[primary] || GENRE_PALETTES.Drama;
  const shift = (seed * 37) % 100;
  return { bg1: pal[0], bg2: pal[1], accent1: pal[2], accent2: pal[3], shift };
}

function buildPosterSvg({ id, title, year, genres, creatorOrDirector, kind, index }) {
  const { bg1, bg2, accent1, accent2, shift } = getPalette(genres, index);
  const lines = wrapText(title, 16, 3);
  const titleFontSize = lines.length >= 3 ? 28 : lines.length === 2 ? 32 : 34;
  const startY = 345 - (lines.length - 1) * 18;
  const cx = 180 + ((shift % 5) - 2) * 26;
  const cy = 195 + ((shift % 3) - 1) * 22;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="540" viewBox="0 0 360 540">
  <defs>
    <linearGradient id="bg_${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="55%" stop-color="${bg2}"/>
      <stop offset="100%" stop-color="#09080c"/>
    </linearGradient>
    <radialGradient id="glow_${id}" cx="50%" cy="38%" r="60%">
      <stop offset="0%" stop-color="${accent1}" stop-opacity="0.32"/>
      <stop offset="55%" stop-color="${accent2}" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="${bg1}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="fade_${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#09080c" stop-opacity="0.05"/>
      <stop offset="55%" stop-color="#09080c" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#09080c" stop-opacity="0.94"/>
    </linearGradient>
  </defs>
  <rect width="360" height="540" fill="url(#bg_${id})"/>
  <rect width="360" height="540" fill="url(#glow_${id})"/>
  <circle cx="${cx}" cy="${cy}" r="118" fill="none" stroke="${accent1}" stroke-opacity="0.24" stroke-width="1.5"/>
  <circle cx="${cx}" cy="${cy}" r="82" fill="${accent2}" fill-opacity="0.08" stroke="${accent2}" stroke-opacity="0.32" stroke-width="1"/>
  <circle cx="${cx}" cy="${cy}" r="42" fill="${accent1}" fill-opacity="0.14"/>
  <path d="M 36 ${390 + (shift % 40)} Q 180 ${150 + (shift % 60)} 324 ${260 - (shift % 50)}" fill="none" stroke="${accent1}" stroke-opacity="0.22" stroke-width="1.2"/>
  <rect width="360" height="540" fill="url(#fade_${id})"/>
  <rect x="18" y="18" width="324" height="504" rx="22" fill="none" stroke="#ffffff" stroke-opacity="0.08" stroke-width="1"/>
  <text x="28" y="48" fill="${accent1}" font-family="DejaVu Sans, Arial, sans-serif" font-size="11" font-weight="700" letter-spacing="2.2">${escapeXml(kind.toUpperCase())} · ${year}</text>
  <text x="332" y="48" text-anchor="end" fill="#ffffff" fill-opacity="0.5" font-family="DejaVu Sans, Arial, sans-serif" font-size="11" font-weight="600">${escapeXml((genres[0] || "Cinema").toUpperCase())}</text>
  ${lines
    .map(
      (line, i) =>
        `<text x="28" y="${startY + i * (titleFontSize + 6)}" fill="#f7f4ee" font-family="DejaVu Serif, Georgia, serif" font-size="${titleFontSize}" font-weight="700">${escapeXml(line)}</text>`
    )
    .join("\n  ")}
  <line x1="28" y1="452" x2="96" y2="452" stroke="${accent1}" stroke-width="2" stroke-opacity="0.75"/>
  <text x="28" y="476" fill="#d4cfc7" font-family="DejaVu Sans, Arial, sans-serif" font-size="12" font-weight="600">${escapeXml(creatorOrDirector.slice(0, 34))}</text>
  <text x="28" y="498" fill="#8f8996" font-family="DejaVu Sans, Arial, sans-serif" font-size="11">${escapeXml(genres.slice(0, 3).join(" · "))}</text>
</svg>`;
}

function buildBackdropSvg({ id, title, year, genres, kind, index }) {
  const { bg1, bg2, accent1, accent2, shift } = getPalette(genres, index);
  const cx = 480 + ((shift % 5) - 2) * 35;
  const cy = 180 + ((shift % 3) - 1) * 20;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="405" viewBox="0 0 720 405">
  <defs>
    <linearGradient id="bbg_${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="50%" stop-color="${bg2}"/>
      <stop offset="100%" stop-color="#09080c"/>
    </linearGradient>
    <radialGradient id="bglow_${id}" cx="68%" cy="42%" r="58%">
      <stop offset="0%" stop-color="${accent1}" stop-opacity="0.34"/>
      <stop offset="55%" stop-color="${accent2}" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="${bg1}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="720" height="405" fill="url(#bbg_${id})"/>
  <rect width="720" height="405" fill="url(#bglow_${id})"/>
  <circle cx="${cx}" cy="${cy}" r="165" fill="none" stroke="${accent1}" stroke-opacity="0.18" stroke-width="1.5"/>
  <circle cx="${cx}" cy="${cy}" r="110" fill="${accent2}" fill-opacity="0.08" stroke="${accent2}" stroke-opacity="0.25" stroke-width="1"/>
  <path d="M 0 ${300 + (shift % 40)} Q 360 ${120 + (shift % 50)} 720 ${220 - (shift % 40)}" fill="none" stroke="${accent1}" stroke-opacity="0.2" stroke-width="1.5"/>
  <text x="680" y="370" text-anchor="end" fill="#ffffff" fill-opacity="0.12" font-family="DejaVu Serif, Georgia, serif" font-size="34" font-weight="700">${escapeXml(title.slice(0, 26))}</text>
  <text x="680" y="388" text-anchor="end" fill="${accent1}" fill-opacity="0.26" font-family="DejaVu Sans, Arial, sans-serif" font-size="11" letter-spacing="3">${escapeXml(kind.toUpperCase())} · ${year}</text>
</svg>`;
}

async function renderPair({ id, title, year, genres, creatorOrDirector, kind, index, posterFile, backdropFile }) {
  const posterPath = path.join(POSTERS_DIR, posterFile);
  const backdropPath = path.join(BACKDROPS_DIR, backdropFile);

  if (!fs.existsSync(posterPath)) {
    const svg = buildPosterSvg({ id, title, year, genres, creatorOrDirector, kind, index });
    await sharp(Buffer.from(svg)).webp({ quality: 82 }).toFile(posterPath);
  }
  if (!fs.existsSync(backdropPath)) {
    const svg = buildBackdropSvg({ id, title, year, genres, kind, index });
    await sharp(Buffer.from(svg)).webp({ quality: 80 }).toFile(backdropPath);
  }
}

async function main() {
  const existingMovies = JSON.parse(
    fs.readFileSync(path.join(ROOT, "data", "movies.json"), "utf8")
  ).map((m) => ({
    ...m,
    title: fixMojibake(m.title),
    description: fixMojibake(m.description),
    longDescription: fixMojibake(m.longDescription),
    cast: m.cast.map((c) => ({
      ...c,
      name: fixMojibake(c.name),
      role: fixMojibake(c.role),
    })),
  }));

  const existingSeries = JSON.parse(
    fs.readFileSync(path.join(ROOT, "data", "series.json"), "utf8")
  ).map((s) => ({
    ...s,
    title: fixMojibake(s.title),
    description: fixMojibake(s.description),
    longDescription: fixMojibake(s.longDescription),
    cast: s.cast.map((c) => ({
      ...c,
      name: fixMojibake(c.name),
      role: fixMojibake(c.role),
    })),
  }));

  const seenMovieTitles = new Set(existingMovies.map((m) => m.title.toLowerCase()));
  const extraMoviesClean = [];
  const variantRegex = /: (IMAX|Criterion|Archive|Restoration|Extended|Director|Encore|70mm|Neon|Special|Black & Chrome|Black & White|Noir Edition|VistaVision|Ghibli|Corner|Ring|Monza|Loop|Winter|Boston|Bates Motel|Nostromo|Reservoir|Candyland|Village|Courtyard|Restart|Arrakis|Trinity|Omaha|Axiom|Final Act|Reverse Cut|Harakiri|Hwaseong|Atelier|Mystery|Dreamscape|Hope|Truth|Founding|Zero to IPS|Journey|Night|Seoul|Heartland|Reflections|Folk|Acid|Acoustic|Definitive|Score|Cartel|Found|Berlinale|Cat|Philly|Lumon|Albuquerque|Ozymandias|Baltimore|Final Chapters|Farmland|Northern Plateau|Fishes|Newark|Part I|Sicily|Waystar|Carmy|Dance|Slough House|Rebellion|Catskills|Final Season|Osaka|Year One|Cycle|Generations|Voices|Phulera|Atomic Era|Multiverse|Daniels Cut|Campus|Part 2|Finale|Folklore|Backwaters|Lokiverse|Anthology|Rescue|Nonlinear|Bengaluru|Comet|Vengeance)/i;

  for (const row of EXTRA_MOVIES) {
    const title = row[0];
    if (seenMovieTitles.has(title.toLowerCase())) continue;
    if (variantRegex.test(title)) continue;
    seenMovieTitles.add(title.toLowerCase());
    extraMoviesClean.push(row);
    if (extraMoviesClean.length === 340) break;
  }
  // Top up to 340 if needed with remaining unique titles
  if (extraMoviesClean.length < 340) {
    for (const row of EXTRA_MOVIES) {
      const title = row[0];
      if (seenMovieTitles.has(title.toLowerCase())) continue;
      seenMovieTitles.add(title.toLowerCase());
      extraMoviesClean.push(row);
      if (extraMoviesClean.length === 340) break;
    }
  }

  const seenSeriesTitles = new Set(existingSeries.map((s) => s.title.toLowerCase()));
  const extraSeriesClean = [];
  for (const row of EXTRA_SERIES) {
    const title = row[0];
    if (seenSeriesTitles.has(title.toLowerCase())) continue;
    if (variantRegex.test(title)) continue;
    seenSeriesTitles.add(title.toLowerCase());
    extraSeriesClean.push(row);
    if (extraSeriesClean.length === 140) break;
  }
  if (extraSeriesClean.length < 140) {
    for (const row of EXTRA_SERIES) {
      const title = row[0];
      if (seenSeriesTitles.has(title.toLowerCase())) continue;
      seenSeriesTitles.add(title.toLowerCase());
      extraSeriesClean.push(row);
      if (extraSeriesClean.length === 140) break;
    }
  }

  const allMovies = [...existingMovies];
  const renderQueue = [];

  extraMoviesClean.forEach((row, idx) => {
    const num = idx + 11;
    const id = `movie_${String(num).padStart(3, "0")}`;
    const [title, year, director, genre, runtime, rating, language, streamingOn, castPairs, description] = row;
    const posterFile = `${id}.webp`;
    const backdropFile = `${id}.webp`;
    const encodedTitle = encodeURIComponent(`${title} ${year} official trailer`);

    allMovies.push({
      _id: id,
      title,
      year,
      director,
      genre,
      runtime,
      rating,
      language,
      description,
      longDescription: `${description} Directed by ${director} (${year}), this ${genre.join(" / ").toLowerCase()} feature runs ${runtime} minutes in ${language}, anchored by memorable performances from ${castPairs.map((c) => c[0]).join(", ")}.`,
      posterUrl: `/images/posters/${posterFile}`,
      backdropUrl: `/images/backdrops/${backdropFile}`,
      trailerUrl: `https://www.youtube.com/results?search_query=${encodedTitle}`,
      cast: castPairs.map(([name, role], cIdx) => ({
        actorId: `${id}_actor_${cIdx + 1}`,
        name,
        role,
        imageUrl: "",
      })),
      streamingOn,
      isTopTen: false,
      topTenRank: num,
      reviewCount: 0,
      createdAt: new Date(Date.UTC(2024, 0, 1 + num)).toISOString(),
    });

    renderQueue.push({
      id,
      title,
      year,
      genres: genre,
      creatorOrDirector: director,
      kind: "Film",
      index: num,
      posterFile,
      backdropFile,
    });
  });

  const allSeries = [...existingSeries];
  extraSeriesClean.forEach((row, idx) => {
    const num = idx + 11;
    const id = `series_${String(num).padStart(3, "0")}`;
    const [title, year, creator, genre, seasons, episodes, rating, language, status, streamingOn, castPairs, description] = row;
    const posterFile = `${id}.webp`;
    const backdropFile = `${id}.webp`;
    const encodedTitle = encodeURIComponent(`${title} ${year} series trailer`);

    allSeries.push({
      _id: id,
      title,
      year,
      creator,
      genre,
      seasons,
      episodes,
      rating,
      language,
      status,
      description,
      longDescription: `${description} Created by ${creator}, spanning ${seasons} ${seasons === 1 ? "season" : "seasons"} and ${episodes} episodes in ${language}, led by ${castPairs.map((c) => c[0]).join(", ")}.`,
      posterUrl: `/images/posters/${posterFile}`,
      backdropUrl: `/images/backdrops/${backdropFile}`,
      trailerUrl: `https://www.youtube.com/results?search_query=${encodedTitle}`,
      streamingOn,
      isTopTen: false,
      topTenRank: num,
      cast: castPairs.map(([name, role], cIdx) => ({
        actorId: `${id}_actor_${cIdx + 1}`,
        name,
        role,
        imageUrl: "",
      })),
      reviewCount: 0,
    });

    renderQueue.push({
      id,
      title,
      year,
      genres: genre,
      creatorOrDirector: creator,
      kind: "Series",
      index: num + 500,
      posterFile,
      backdropFile,
    });
  });

  // Render images in batches of 20
  const BATCH = 20;
  for (let i = 0; i < renderQueue.length; i += BATCH) {
    const chunk = renderQueue.slice(i, i + BATCH);
    await Promise.all(chunk.map((item) => renderPair(item)));
  }

  fs.writeFileSync(
    path.join(ROOT, "data", "movies.json"),
    JSON.stringify(allMovies, null, 2),
    "utf8"
  );
  fs.writeFileSync(
    path.join(ROOT, "data", "series.json"),
    JSON.stringify(allSeries, null, 2),
    "utf8"
  );

  console.log(`Generated ${allMovies.length} movies + ${allSeries.length} series = ${allMovies.length + allSeries.length} titles.`);
  console.log(`Rendered ${renderQueue.length * 2} lightweight WebP images.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
