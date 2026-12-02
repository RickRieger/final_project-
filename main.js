// App-etizing Recipes: search recipes by name or ingredient, or browse by
// region or category, with more results loading as you scroll.
//
// Recipes come from TheMealDB (https://www.themealdb.com/api.php), which
// needs no key. (The 2021 version used Edamam, which needs a private key
// that visitors had to paste in.) The "1" in the address is TheMealDB's
// free key for learning and personal projects.

const API = 'https://www.themealdb.com/api/json/v1/1';
const PAGE_SIZE = 6;

// Each carousel region and the TheMealDB cuisines it covers. TheMealDB
// files some cuisines under a nationality ("British") and others under a
// country ("France"), so each name below is one it actually answers to.
const REGIONS = {
    'Mexican': ['Mexican'],
    'French': ['France'],
    'American': ['United States'],
    'Asian': ['Chinese', 'Japanese', 'Thai', 'Vietnamese', 'Malaysian', 'Filipino', 'Cambodia'],
    'British': ['British'],
    'Caribbean': ['Jamaican'],
    'Central European': ['Polish', 'Austria', 'Slovakia', 'Croatian'],
    'Chinese': ['Chinese'],
    'Eastern European': ['Polish', 'Russian', 'Ukrainian', 'Croatian', 'Slovakia'],
    'Indian': ['India'],
    'Italian': ['Italian'],
    'Japanese': ['Japanese'],
    'Mediterranean': ['Greece', 'Spain', 'Italian', 'Turkey', 'Morocco', 'Portugal'],
    'Middle Eastern': ['Turkey', 'Egyptian', 'Syrian', 'Saudi Arabia', 'Tunisian', 'Morocco'],
    'Nordic': ['Norway', 'Denmark'],
    'South American': ['Argentina', 'Brazil', 'Colombia', 'Venezuela', 'Chile', 'Uruguay'],
    'South East Asian': ['Thai', 'Vietnamese', 'Malaysian', 'Filipino', 'Cambodia'],
};

const resultsContainer = $('#results-container');
const resultsSummary = $('#results-summary');
const loading = $('.loader');

// The current list of matching recipes, and how many are on the page
let currentMeals = [];
let shown = 0;
let isLoading = false;


/******************
 * FETCHING       *
 ******************/

async function getJSON(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`TheMealDB answered ${response.status}`);
    }
    return response.json();
}

// Search by recipe name; if nothing matches, try it as an ingredient
// (so "salmon" finds dishes made with salmon, not only ones named after it)
async function searchRecipes(text) {
    const byName = await getJSON(`${API}/search.php?s=${encodeURIComponent(text)}`);
    if (byName.meals) {
        return byName.meals;
    }
    const byIngredient = await getJSON(`${API}/filter.php?i=${encodeURIComponent(text)}`);
    return byIngredient.meals || [];
}

// Every recipe in a region: one request per cuisine, merged without repeats
async function regionRecipes(region) {
    const lists = await Promise.all(
        REGIONS[region].map((area) => getJSON(`${API}/filter.php?a=${encodeURIComponent(area)}`))
    );
    const byId = new Map();
    for (const list of lists) {
        for (const meal of list.meals || []) {
            byId.set(meal.idMeal, meal);
        }
    }
    return [...byId.values()].sort((a, b) => a.strMeal.localeCompare(b.strMeal));
}

async function categoryRecipes(category) {
    const list = await getJSON(`${API}/filter.php?c=${encodeURIComponent(category)}`);
    return list.meals || [];
}

// The region and category lists only include each recipe's name and
// photo; the ingredients and instructions need one more request each
async function withDetails(meal) {
    if (meal.strInstructions) {
        return meal;
    }
    const data = await getJSON(`${API}/lookup.php?i=${meal.idMeal}`);
    return data.meals[0];
}


/******************
 * SHOWING        *
 ******************/

// TheMealDB keeps up to 20 ingredients per recipe in strIngredient1..20,
// with the amounts in strMeasure1..20
function ingredientsOf(meal) {
    const lines = [];
    for (let n = 1; n <= 20; n++) {
        const ingredient = (meal[`strIngredient${n}`] || '').trim();
        const measure = (meal[`strMeasure${n}`] || '').trim();
        if (ingredient) {
            lines.push(measure ? `${measure} ${ingredient}` : ingredient);
        }
    }
    return lines;
}

function displayRecipe(meal) {
    const recipeElement = $('<div class="item"></div>');
    recipeElement.append($('<span class="name"></span>').text(meal.strMeal));
    recipeElement.append($('<img class="pic">').attr({ src: meal.strMealThumb, alt: meal.strMeal, loading: 'lazy' }));

    const list = $('<ul class="results"></ul>');
    for (const line of ingredientsOf(meal)) {
        list.append($('<li></li>').text(line));
    }

    const instructions = $('<details class="instructions"><summary>Instructions</summary></details>');
    instructions.append($('<p></p>').text(meal.strInstructions || ''));

    const source = meal.strSource || `https://www.themealdb.com/meal/${meal.idMeal}`;
    const link = $('<a target="_blank" rel="noopener">see the full recipe</a>').attr('href', source);

    resultsContainer.append(recipeElement, list, instructions, link, $('<hr>'));
}

// Show the next few recipes; called again as you scroll to the bottom
async function showNextPage() {
    if (isLoading || shown >= currentMeals.length) {
        return;
    }
    isLoading = true;
    loading.addClass('show');
    try {
        const batch = await Promise.all(currentMeals.slice(shown, shown + PAGE_SIZE).map(withDetails));
        batch.forEach(displayRecipe);
        shown += batch.length;
    } catch (error) {
        resultsSummary.text('TheMealDB didn\'t answer. Please try again.');
    }
    loading.removeClass('show');
    isLoading = false;
}

// Show one section (welcome, carousel, category picker or results)
function showSection(selector) {
    $('#welcome-section, #myCarousel, #category-section, #results-section').hide();
    $(selector).css('display', selector === '#results-section' ? 'flex' : 'block');
}

// Start a new list of results
async function showResults(findRecipes, description) {
    showSection('#results-section');
    resultsContainer.empty();
    currentMeals = [];
    shown = 0;
    resultsSummary.text('Looking for recipes...');
    loading.addClass('show');
    try {
        currentMeals = await findRecipes();
    } catch (error) {
        loading.removeClass('show');
        resultsSummary.text('TheMealDB didn\'t answer. Please try again.');
        return;
    }
    loading.removeClass('show');
    resultsSummary.text(
        currentMeals.length === 0
            ? `No recipes found for ${description}. Try another word?`
            : `${currentMeals.length} recipe${currentMeals.length === 1 ? '' : 's'} for ${description}`
    );
    await showNextPage();
}


/******************
 * EVENTS         *
 ******************/

// Search (the button or Enter)
$('#search-nav').on('submit', (event) => {
    event.preventDefault();
    const text = $('#search').val().trim();
    if (text === '') {
        $('#search').focus();
        return;
    }
    showResults(() => searchRecipes(text), `"${text}"`);
});

$('#region-link, .show-regions').on('click', (event) => {
    event.preventDefault();
    showSection('#myCarousel');
});

$('#category-link, .show-categories').on('click', (event) => {
    event.preventDefault();
    showSection('#category-section');
});

$('.region-buttons').on('click', function () {
    const region = this.value;
    showResults(() => regionRecipes(region), `${region} cuisine`);
});

$('#button-category').on('click', () => {
    const category = $('#category').val();
    showResults(() => categoryRecipes(category), `the ${category} category`);
});

// "Lazy loading": near the bottom of the page, add the next few recipes
window.addEventListener('scroll', () => {
    const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
    if (scrollTop + clientHeight >= scrollHeight - 200) {
        showNextPage();
    }
});
