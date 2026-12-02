# App-etizing Recipes

### 🔗 Live site: **[rickrieger.github.io/final_project-](https://rickrieger.github.io/final_project-/)**

My **final project** for the front-end part of the **Code Immersives** bootcamp in New York City (**May 2021**): a colorful recipe finder. Search for a recipe by name or ingredient, or browse by **region** (a carousel of 17 cuisines) or by **category**. Each recipe shows its photo, its ingredients with amounts, the instructions, and a link to the full recipe. More recipes load as you scroll down. I came back in **December 2021** to add links to the code, favicons and media queries.

## Features

- Search for any recipe using keywords, such as chicken, pizza, fish or vegetables. If no recipe name matches, the word is tried as an ingredient.
- Browse recipes by region (Mexican, French, Italian, …) in a Bootstrap carousel.
- Browse recipes by category (breakfast, desserts, seafood, vegetarian, …).
- A fun and colorful interface, with an animated loader.
- "Lazy loading": six recipes at a time, with more added when you scroll near the bottom.
- Mobile-first design.
- `async` / `await` functions to fetch the data.

## How it works

**`async` / `await` with `fetch`.** Each search is an `async` function, and `await` pauses it until the answer arrives. That reads like ordinary step-by-step code instead of a chain of `.then()` calls:

```js
async function searchRecipes(text) {
    const byName = await getJSON(`${API}/search.php?s=${encodeURIComponent(text)}`);
    if (byName.meals) {
        return byName.meals;
    }
    const byIngredient = await getJSON(`${API}/filter.php?i=${encodeURIComponent(text)}`);
    return byIngredient.meals || [];
}
```

**A region is several requests at once.** "Asian" covers Chinese, Japanese, Thai, Vietnamese and more. The page asks for each cuisine at the same time with `Promise.all`, then merges the lists and drops any recipe that appears twice.

**Lazy loading.** The full list of matches is kept, but only six recipes are shown at first. When you scroll within 200px of the bottom, the next six are fetched and added. The region and category lists include only names and photos, so each recipe's details are fetched as it's about to appear, not all hundred-plus up front.

**Data from [TheMealDB](https://www.themealdb.com/)**, a free recipe database. It needs no key for learning and personal projects.

## Run it

It's a static page, so there's nothing to install: open `index.html` in a browser. It's published with **GitHub Pages** from the `master` branch.

## Cleanup log

### 2026-12-02

The app worked in 2021, but only if you had an API key, and the way the key was handled needed fixing first.

**1. API keys removed from the repo, and from its history**

*Why:* the recipe API I used, Edamam, needs a private app ID and key. A file in this repo, `API-KEYS.md`, held three pairs of them in plain text. It was meant to stay private: I'd listed it in an ignore file, but that file was named `gitignore` instead of `.gitignore`, so Git never actually ignored anything, and the keys were public on GitHub from December 2021. The file is now removed from **every commit**, by rewriting the history, and the ignore file has its proper name. (Anyone who copied the keys before this could still use them, so they should be cancelled in the Edamam account.)

**2. No key needed any more**

*Why:* visitors had to paste a key into the page before they could search, and the page offered **my** key as a PDF download from my S3 bucket. So the key was shared with anyone anyway, and every first-time visitor had to download a file before the app did anything. The app now uses **TheMealDB**, which needs no key. The key box, the "Please submit API key first" message and the download link are gone, and the "Powered by Edamam" logo is now a TheMealDB credit.

**3. Search, regions and categories rebuilt for the new API**

*Why:* switching APIs meant rewriting the requests, and that fixed several old bugs along the way.

- **Choices that stuck.** A region or meal type, once chosen, stayed attached to **every** later search, so searching "pizza" after choosing Mexican still searched only Mexican recipes.
- **Spaces in searches.** Only the first space in a search was encoded.
- **The loader always waited 4 seconds.** It ran a fixed 4-second timer on every scroll, whether or not the data was ready.
- **Loading more needed the exact bottom.** The next batch loaded only at the exact bottom pixel, which some screens never reach.
- **Regions.** Each carousel region now maps to the TheMealDB cuisines it covers. "Kosher" is gone, because TheMealDB has no such list, and so is a duplicate British slide. The Caribbean slide I'd commented out is back, with Jamaican recipes. Each photo's alt text now names its food; most of them said "New York".
- **Categories.** "Meal-type" (breakfast, lunch, dinner) was an Edamam feature, so it's now "by category", using TheMealDB's categories. I removed a dish-type section that was never wired up.
- **Searching.** Search works with Enter as well as the button, and a search with no results says so.

**4. Small fixes**

*Why:* the recipe name's `class` attribute had curly quotes (`class=”name ”`), so its style never applied. The phone and PNG icon links started with `/`, which on GitHub Pages pointed at my portfolio's icons. I removed a `.vscode` editor setting, and added version tags to the script and stylesheet links so returning visitors get the new code.

I tested it in a browser: a name search ("chicken": 25 recipes, six shown, six more on scroll), an ingredient search ("salmon"), a search with no results, two regions (Mexican and Nordic), and the Dessert category. I also checked at 375px and 1280px wide.
