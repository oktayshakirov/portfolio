/**
 * Highlights Module
 * Keeps the years of experience and the GitHub repository count up to date, so
 * they never need to be edited by hand. The app and website counts are written
 * into index.html by scripts/build-projects.mjs.
 */

const CAREER_START_YEAR = 2022;
const GITHUB_USERNAME = "oktayshakirov";

/**
 * Set the text of a highlight value
 * @param {string} key - data-highlight attribute value
 * @param {string|number} value - Value to display
 */
const setHighlight = (key, value) => {
  const element = document.querySelector(`[data-highlight="${key}"]`);
  if (element) element.textContent = value;
};

/**
 * Initialize years of experience and the public GitHub repository count
 */
export const initHighlights = async () => {
  setHighlight("years", `${new Date().getFullYear() - CAREER_START_YEAR}+`);

  try {
    const response = await fetch(
      `https://api.github.com/users/${GITHUB_USERNAME}`,
    );
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const { public_repos: publicRepos } = await response.json();
    if (publicRepos) setHighlight("repos", publicRepos);
  } catch (error) {
    console.error("Error loading GitHub repository count:", error);
  }
};
