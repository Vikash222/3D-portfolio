import fs from "node:fs/promises";
import path from "node:path";
import { DEFAULT_PORTFOLIO } from "./default-portfolio";
import { portfolioSchema, type PortfolioData } from "./portfolio-schema";

const DEFAULT_DATA_PATH = path.join(process.cwd(), "data", "portfolio.json");

export async function readPortfolio(filePath = DEFAULT_DATA_PATH): Promise<PortfolioData> {
  try {
    const raw = await fs.readFile(/*turbopackIgnore: true*/ filePath, "utf8");
    const parsed = portfolioSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
  } catch {
    // Seed defaults on first read or invalid file
  }
  await savePortfolio(DEFAULT_PORTFOLIO, filePath);
  return DEFAULT_PORTFOLIO;
}

export async function savePortfolio(
  input: PortfolioData,
  filePath = DEFAULT_DATA_PATH,
): Promise<PortfolioData> {
  const validated = portfolioSchema.parse({
    ...input,
    updatedAt: new Date().toISOString(),
  });
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tempPath = `${filePath}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(validated, null, 2), "utf8");
  await fs.rename(tempPath, filePath);
  return validated;
}

export async function resetPortfolio(filePath = DEFAULT_DATA_PATH): Promise<PortfolioData> {
  return savePortfolio(DEFAULT_PORTFOLIO, filePath);
}
