(function ($) {
  'use strict';

  const $content = $('#pageContent');
  const titles = {
    dashboard: 'A little better, every day.',
    meals: 'Thoughtful choices, one meal at a time.',
    foods: 'A food library that feels like yours.',
    plans: 'Make a little room for planning.',
    goals: 'Your goals, at your pace.',
    water: 'A little hydration goes a long way.',
    weight: 'Notice your progress over time.',
    reports: 'Patterns, not perfection.',
    profile: 'Your space, your preferences.'
  };
  let activePage = 'dashboard';
  let cachedFoods = [];
  let currentPlanFrom = weekStart(localDate());

  function localDate(date) {
    const value = date || new Date();
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
  }

  function number(value, decimals) {
    const parsed = Number(value || 0);
    return parsed.toLocaleString(undefined, { maximumFractionDigits: decimals === undefined ? 0 : decimals });
  }

  function pct(value, goal) {
    return goal > 0 ? Math.min(100, Math.round((Number(value || 0) / Number(goal)) * 100)) : 0;
  }

  function api(method, url, data) {
    return $.ajax({
      method,
      url,
      data: data === undefined ? undefined : JSON.stringify(data),
      contentType: data === undefined ? undefined : 'application/json',
      dataType: 'json'
    }).catch((xhr) => {
      const message = xhr.responseJSON && xhr.responseJSON.error ? xhr.responseJSON.error : 'Something went wrong. Please try again.';
      toast(message, true);
      if ($content.find('.page-loading').length) {
        $content.html(`<div class="page-error">${esc(message)} <button type="button" class="text-button" data-retry>Try again</button></div>`);
      }
      throw new Error(message);
    });
  }

  function toast(message, isError) {
    const $toast = $('#toast');
    $toast.text(message).toggleClass('error', Boolean(isError)).addClass('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => $toast.removeClass('show'), 3200);
  }

  function loading() {
    $content.html('<div class="page-loading"><span class="spinner-border spinner-border-sm"></span> Loading your wellness data…</div>');
  }

  function heading(kicker, title, description, action) {
    return `<div class="page-heading"><div><span class="eyebrow">${esc(kicker)}</span><h1>${esc(title)}</h1><p>${esc(description)}</p></div>${action || ''}</div>`;
  }

  function empty(icon, message) {
    return `<div class="empty-state"><i class="bi ${icon}"></i>${esc(message)}</div>`;
  }

  function progress(value, goal, color) {
    return `<div class="progress-track ${color || ''}"><span style="width:${pct(value, goal)}%"></span></div>`;
  }

  function stat(label, value, unit, goal, icon, tone) {
    const target = goal ? `<div class="stat-hint">of ${number(goal)} ${esc(unit)} goal</div>${progress(value, goal, tone === 'blue' ? 'blue' : '')}` : `<div class="stat-hint">Your daily summary</div>`;
    return `<article class="stat-card"><div class="stat-top"><span class="eyebrow">${esc(label)}</span><span class="stat-icon ${tone || ''}"><i class="bi ${icon}"></i></span></div><div class="stat-value">${number(value, 1)} <span>${esc(unit)}</span></div>${target}</article>`;
  }

  function updateTopbar(page) {
    $('#topbarTitle').text(titles[page] || titles.dashboard);
    $('#todayLabel').text(new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }));
    $('.side-nav [data-page], .profile-link').removeClass('active');
    $(`.side-nav [data-page="${page}"], .profile-link[data-page="${page}"]`).addClass('active');
  }

  function loadPage(page) {
    activePage = page;
    updateTopbar(page);
    $('#sidebar').removeClass('open');
    $('#sidebarScrim').removeClass('visible');
    loading();
    const loaders = {
      dashboard: renderDashboard, foods: renderFoods, meals: renderMeals,
      goals: renderGoals, plans: renderPlans, water: renderWater,
      weight: renderWeight, reports: renderReports, profile: renderProfile
    };
    (loaders[page] || renderDashboard)();
  }

  function renderDashboard() {
    api('GET', `/api/dashboard?date=${localDate()}`).done((data) => {
      const goals = data.goals;
      const meals = data.meals.length
        ? data.meals.map((meal) => {
          const calories = meal.foods.reduce((sum, food) => sum + food.calories, 0);
          const names = meal.foods.map((food) => esc(food.name)).join(', ');
          const icons = { breakfast: 'bi-sunrise', lunch: 'bi-sun', dinner: 'bi-moon-stars', snack: 'bi-cup-hot' };
          return `<div class="meal-row"><span class="meal-emoji"><i class="bi ${icons[meal.meal_type] || 'bi-egg-fried'}"></i></span><span class="meal-row-copy"><strong>${esc(meal.meal_type)}</strong><small>${names || 'No food details'}</small></span><span class="meal-kcal">${number(calories)} kcal</span></div>`;
        }).join('')
        : empty('bi-journal-plus', 'Nothing logged today yet. Your next meal is a fresh start.');
      const activities = data.activities.length
        ? data.activities.map((item) => `<div class="activity-item"><span class="activity-dot"></span><span>${esc(item.activity)}</span></div>`).join('')
        : '<div class="subtle-note">Your recent activity will show here as you log.</div>';
      const weightText = data.weight.current_kg === null ? 'No measurement yet' : `${number(data.weight.current_kg, 1)} kg`;
      $content.html(`
        <div class="dashboard-greeting">
          <div><span class="eyebrow">YOUR DAY, IN BALANCE</span><h1>Welcome, ${esc(window.sndmsUserName || '')}.</h1><p>${new Date(`${data.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} · A little care adds up.</p></div>
          <div class="greeting-art"><i class="bi bi-flower2"></i><span class="greeting-leaf"><i class="bi bi-stars"></i></span></div>
        </div>
        <div class="stats-grid">
          ${stat('ENERGY', data.nutrition.calories, 'kcal', goals.calories, 'bi-lightning-charge', 'amber')}
          ${stat('PROTEIN', data.nutrition.protein_g, 'g', goals.protein_g, 'bi-egg', '')}
          ${stat('CARBOHYDRATES', data.nutrition.carbohydrates_g, 'g', goals.carbohydrates_g, 'bi-basket', 'blue')}
          ${stat('FAT', data.nutrition.fat_g, 'g', goals.fat_g, 'bi-droplet-half', 'rose')}
          ${stat('FIBRE', data.nutrition.fibre_g, 'g', goals.fibre_g, 'bi-flower1', '')}
        </div>
        <div class="dashboard-columns">
          <section class="card-soft card-pad meal-summary-card">
            <div class="card-heading"><h2 class="section-title">Today's meals</h2><button class="text-button" data-page="meals">Open journal <i class="bi bi-arrow-right"></i></button></div>
            <div class="meal-list">${meals}</div>
          </section>
          <section class="card-soft card-pad daily-focus-card">
            <div class="card-heading"><h2 class="section-title">Daily rhythm</h2><span class="stat-icon blue"><i class="bi bi-droplet"></i></span></div>
            <div class="goal-row"><div class="goal-row-head"><span>Water</span><strong>${number(data.water.consumed_ml)} / ${number(data.water.target_ml)} ml</strong></div>${progress(data.water.consumed_ml, data.water.target_ml, 'blue')}</div>
            <div class="goal-row"><div class="goal-row-head"><span>Current weight</span><strong>${esc(weightText)}</strong></div><div class="subtle-note">${data.weight.target_kg ? `Personal target: ${number(data.weight.target_kg, 1)} kg` : 'Add a personal target when you are ready.'}</div></div>
            <div class="quick-actions">
              <button class="quick-action" data-page="meals"><i class="bi bi-plus-circle"></i><span>Record a meal</span><i class="bi bi-chevron-right"></i></button>
              <button class="quick-action" data-page="water"><i class="bi bi-droplet-half"></i><span>Track water</span><i class="bi bi-chevron-right"></i></button>
              <button class="quick-action" data-page="weight"><i class="bi bi-person-standing"></i><span>Log your weight</span><i class="bi bi-chevron-right"></i></button>
            </div>
          </section>
          <section class="card-soft card-pad">
            <div class="card-heading"><h2 class="section-title">A few recent steps</h2><span class="stat-icon"><i class="bi bi-activity"></i></span></div>
            <div class="activity-list">${activities}</div>
          </section>
          <section class="card-soft card-pad">
            <div class="card-heading"><h2 class="section-title">A gentle reminder</h2><span class="stat-icon rose"><i class="bi bi-heart"></i></span></div>
            <p class="subtle-note" style="line-height:1.8">Your targets are personal tracking aids, not medical prescriptions. Use them as a guide, and adjust them to suit your needs.</p>
            <button class="btn-outline-green" data-page="goals"><i class="bi bi-sliders"></i> Review your goals</button>
          </section>
        </div>`);
    });
  }

  function renderFoods() {
    const search = $('#foodSearch').val() || '';
    const category = $('#foodCategory').val() || '';
    api('GET', `/api/foods?search=${encodeURIComponent(search)}&category=${encodeURIComponent(category)}`).done((foods) => {
      cachedFoods = foods;
      const categories = [...new Set(foods.map((food) => food.category))].sort();
      const categoryOptions = ['<option value="">All categories</option>'].concat(categories.map((item) => `<option value="${esc(item)}" ${item === category ? 'selected' : ''}>${esc(item)}</option>`)).join('');
      const rows = foods.length ? foods.map((food) => {
        const custom = Number(food.owner_id) > 0;
        const record = esc(JSON.stringify(food));
        return `<tr><td><span class="food-name">${esc(food.name)}</span><span class="food-sub">${number(food.serving_quantity, 1)} ${esc(food.serving_unit)} serving ${custom ? '<span class="pill">My food</span>' : ''}</span></td><td>${esc(food.category)}</td><td>${number(food.calories)} kcal</td><td>${number(food.protein_g, 1)} g</td><td>${number(food.carbohydrates_g, 1)} g</td><td>${custom ? `<div class="row-actions"><button class="action-icon edit-food" title="Edit food" data-record="${record}"><i class="bi bi-pencil"></i></button><button class="action-icon delete delete-food" title="Delete food" data-id="${food.id}"><i class="bi bi-trash3"></i></button></div>` : '<span class="subtle-note">Library</span>'}</td></tr>`;
      }).join('') : `<tr><td colspan="6">${empty('bi-search', 'No foods found. Try another search or add your own food.')}</td></tr>`;
      $content.html(`
        ${heading('FOOD LIBRARY', 'Food, made personal.', 'Browse everyday favourites or save a custom food with its serving details.', '<button class="btn-green" data-scroll="#foodForm"><i class="bi bi-plus-lg"></i> Add custom food</button>')}
        <div class="toolbar"><input id="foodSearch" class="form-control" type="search" placeholder="Search foods…" value="${esc(search)}"><select id="foodCategory" class="form-select">${categoryOptions}</select><span class="subtle-note">${foods.length} foods</span></div>
        <form id="foodForm" class="card-soft form-card" data-form="food">
          <div class="card-heading"><div><h2 class="section-title" id="foodFormTitle">Add your custom food</h2><p class="section-subtitle">Nutrition values are per defined serving.</p></div><button class="btn-muted" type="button" id="resetFoodForm">Clear</button></div>
          <input type="hidden" name="id">
          <div class="form-grid">
            <div><label class="form-label">Food name</label><input class="form-control" name="name" required minlength="2" maxlength="120" placeholder="e.g. homemade lentil stew"></div>
            <div><label class="form-label">Category</label><input class="form-control" name="category" required maxlength="60" placeholder="e.g. Rwandan, Fruit"></div>
            <div><label class="form-label">Serving quantity</label><input class="form-control" name="serving_quantity" type="number" min=".01" step=".01" required value="100"></div>
            <div><label class="form-label">Serving unit</label><input class="form-control" name="serving_unit" required maxlength="30" value="g" placeholder="g, ml, slice…"></div>
            ${[['calories','Calories (kcal)'],['protein_g','Protein (g)'],['carbohydrates_g','Carbohydrates (g)'],['fat_g','Fat (g)'],['fibre_g','Fibre (g)']].map(([name,label]) => `<div><label class="form-label">${label}</label><input class="form-control" name="${name}" type="number" min="0" max="10000" step=".1" required value="0"></div>`).join('')}
          </div>
          <div class="form-actions"><button class="btn-green" type="submit"><i class="bi bi-check2"></i> Save food</button></div>
        </form>
        <section class="card-soft card-pad"><div class="card-heading"><h2 class="section-title">Available foods</h2><span class="subtle-note">Values are per listed serving</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Food</th><th>Category</th><th>Energy</th><th>Protein</th><th>Carbs</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></section>`);
      $('#foodSearch').on('input', debounce(() => renderFoods(), 250));
      $('#foodCategory').on('change', () => renderFoods());
    });
  }

  function clearFoodForm() {
    const form = $('#foodForm')[0];
    if (!form) return;
    form.reset();
    form.elements.id.value = '';
    form.elements.serving_quantity.value = '100';
    form.elements.serving_unit.value = 'g';
    $('#foodFormTitle').text('Add your custom food');
  }

  function mealEntryRow(entry) {
    const selected = entry && entry.food_id ? String(entry.food_id) : '';
    const options = ['<option value="">Choose a food…</option>'].concat(cachedFoods.map((food) =>
      `<option value="${food.id}" ${String(food.id) === selected ? 'selected' : ''}>${esc(food.name)} · ${number(food.calories)} kcal/${esc(food.serving_unit)}</option>`
    )).join('');
    return `<div class="item-row"><div><label class="form-label">Food</label><select class="form-select entry-food" required>${options}</select></div><div><label class="form-label">Servings</label><input class="form-control entry-quantity" type="number" min=".01" max="1000" step=".01" value="${entry ? esc(entry.quantity) : '1'}" required></div><button type="button" class="action-icon delete remove-item" title="Remove food"><i class="bi bi-x-lg"></i></button></div>`;
  }

  function renderMeals(dateValue, editMeal) {
    const date = dateValue || localDate();
    Promise.all([
      api('GET', `/api/foods`),
      api('GET', `/api/meals?date=${encodeURIComponent(date)}`)
    ]).then(([foods, meals]) => {
      cachedFoods = foods;
      const mealRows = meals.length ? meals.map((meal) => {
        const sum = meal.entries.reduce((total, entry) => total + Number(entry.calories), 0);
        const items = meal.entries.map((entry) => `<div class="record-row"><div><strong>${esc(entry.food_name)}</strong><small>${number(entry.quantity, 2)} servings · ${number(entry.protein_g, 1)} g protein · ${number(entry.fibre_g, 1)} g fibre</small></div><span class="record-value">${number(entry.calories)} kcal</span></div>`).join('');
        const record = esc(JSON.stringify(meal));
        return `<section class="card-soft card-pad" style="margin-bottom:13px"><div class="card-heading"><div><span class="pill">${esc(meal.meal_type)}</span><span class="subtle-note" style="margin-left:8px">${number(sum)} kcal</span></div><div class="row-actions"><button class="action-icon edit-meal" title="Edit meal" data-record="${record}"><i class="bi bi-pencil"></i></button><button class="action-icon delete delete-meal" title="Delete meal" data-id="${meal.id}"><i class="bi bi-trash3"></i></button></div></div><div class="record-list">${items}</div>${meal.notes ? `<p class="subtle-note" style="margin:12px 0 0">${esc(meal.notes)}</p>` : ''}</section>`;
      }).join('') : empty('bi-journal-plus', 'No meals logged for this day. Add a meal to get started.');
      const entries = editMeal ? editMeal.entries.map(mealEntryRow).join('') : mealEntryRow(null);
      $content.html(`
        ${heading('MEAL JOURNAL', 'Your meal journal.', 'Record what you eat and see nutrition totals calculated from the food library.')}
        <div class="card-soft card-pad" style="margin-bottom:16px"><div class="week-head"><div><h2 class="section-title">Choose a day</h2><p class="section-subtitle" style="margin:0">Review or update your meals for this date.</p></div><div class="day-nav"><input id="mealDate" class="form-control date-control" type="date" value="${esc(date)}"><button id="todayMeals" class="btn-muted" type="button">Today</button></div></div></div>
        <form id="mealForm" class="card-soft form-card" data-form="meal">
          <div class="card-heading"><div><h2 class="section-title" id="mealFormTitle">${editMeal ? 'Edit meal' : 'Add a meal'}</h2><p class="section-subtitle">Nutrition totals are calculated securely when saved.</p></div>${editMeal ? '<button class="btn-muted" type="button" id="cancelMealEdit">Cancel edit</button>' : ''}</div>
          <input type="hidden" name="id" value="${editMeal ? esc(editMeal.id) : ''}">
          <div class="form-grid"><div><label class="form-label">Meal date</label><input class="form-control" name="meal_date" type="date" required value="${esc(editMeal ? editMeal.meal_date : date)}"></div><div><label class="form-label">Meal</label><select class="form-select" name="meal_type" required>${['breakfast','lunch','dinner','snack'].map((type) => `<option value="${type}" ${editMeal && editMeal.meal_type === type ? 'selected' : ''}>${type[0].toUpperCase() + type.slice(1)}</option>`).join('')}</select></div><div class="span-2"><label class="form-label">Notes <span class="subtle-note">(optional)</span></label><input class="form-control" name="notes" maxlength="500" value="${editMeal ? esc(editMeal.notes || '') : ''}" placeholder="A note for yourself"></div></div>
          <div style="margin-top:15px"><label class="form-label">Foods and portions</label><div id="mealEntries">${entries}</div><button class="btn-outline-green" type="button" id="addMealItem"><i class="bi bi-plus"></i> Add another food</button></div>
          <div class="form-actions"><button class="btn-green" type="submit"><i class="bi bi-check2"></i> ${editMeal ? 'Update meal' : 'Save meal'}</button></div>
        </form>
        <div class="card-heading" style="margin-top:21px"><h2 class="section-title">Meals on ${new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</h2><span class="subtle-note">${meals.length} ${meals.length === 1 ? 'meal' : 'meals'}</span></div>${mealRows}`);
    }).catch(() => {});
  }

  function renderGoals() {
    Promise.all([api('GET', '/api/goals'), api('GET', `/api/dashboard?date=${localDate()}`)]).then(([goals, todayData]) => {
      const fields = [
        ['calories','Daily calories (kcal)','bi-lightning-charge'], ['protein_g','Protein (g)','bi-egg'],
        ['carbohydrates_g','Carbohydrates (g)','bi-basket'], ['fat_g','Fat (g)','bi-droplet-half'],
        ['fibre_g','Fibre (g)','bi-flower1']
      ];
      $content.html(`
        ${heading('NUTRITION GOALS', 'Targets that support your day.', 'Set personal tracking goals. These are not medical prescriptions.')}
        <div class="two-col">
          <form id="goalForm" class="card-soft form-card" data-form="goals">
            <h2 class="section-title">Daily nutrition goals</h2><p class="section-subtitle">You can adjust these whenever your needs change.</p>
            <div class="form-grid">${fields.map(([name,label]) => `<div><label class="form-label">${label}</label><input class="form-control" name="${name}" type="number" min="0" max="100000" step=".1" required value="${esc(goals[name])}"></div>`).join('')}
              <div><label class="form-label">Weight goal (kg)</label><input class="form-control" name="target_weight_kg" type="number" min="20" max="500" step=".1" value="${goals.target_weight_kg === null ? '' : esc(goals.target_weight_kg)}" placeholder="Optional"></div>
            </div><div class="form-actions"><button class="btn-green" type="submit"><i class="bi bi-check2"></i> Save goals</button></div>
          </form>
          <section class="card-soft card-pad"><h2 class="section-title">Today's progress</h2><p class="section-subtitle">Consumed compared with the goals you set.</p>
            ${fields.map(([name,label]) => `<div class="goal-row"><div class="goal-row-head"><span>${label}</span><strong>${number(todayData.nutrition[name], 1)} / ${number(goals[name], 1)}</strong></div>${progress(todayData.nutrition[name], goals[name])}</div>`).join('')}
            <div class="insight-box"><i class="bi bi-info-circle"></i> Goals are for personal tracking and may not suit every person. Consider qualified guidance for individual nutrition advice.</div>
          </section>
        </div>`);
    }).catch(() => {});
  }

  function weekStart(date) {
    const value = new Date(`${date}T12:00:00`);
    value.setDate(value.getDate() - ((value.getDay() + 6) % 7));
    return localDate(value);
  }

  function shiftDate(date, days) {
    const value = new Date(`${date}T12:00:00`);
    value.setDate(value.getDate() + days);
    return localDate(value);
  }

  function renderPlans(fromValue, editPlan) {
    const from = fromValue || weekStart(localDate());
    currentPlanFrom = from;
    const to = shiftDate(from, 6);
    Promise.all([api('GET', `/api/plans?from=${from}&to=${to}`), api('GET', '/api/foods')]).then(([plans, foods]) => {
      cachedFoods = foods;
      const rows = plans.length ? plans.map((plan) => `<tr><td>${new Date(`${plan.plan_date}T12:00:00`).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})}</td><td><span class="pill">${esc(plan.meal_type)}</span></td><td><span class="food-name">${esc(plan.food_name)}</span><span class="food-sub">${number(plan.quantity,2)} servings · ${number(plan.planned_calories)} planned kcal</span></td><td>${number(plan.actual_calories)} kcal</td><td><div class="row-actions"><button class="action-icon edit-plan" title="Edit plan" data-record="${esc(JSON.stringify(plan))}"><i class="bi bi-pencil"></i></button><button class="action-icon delete delete-plan" title="Delete plan" data-id="${plan.id}"><i class="bi bi-trash3"></i></button></div></td></tr>`).join('') : `<tr><td colspan="5">${empty('bi-calendar-plus','No planned foods for this week. Add a meal plan to get started.')}</td></tr>`;
      const foodOptions = ['<option value="">Choose a food…</option>'].concat(foods.map((food) => `<option value="${food.id}" ${editPlan && String(editPlan.food_id) === String(food.id) ? 'selected' : ''}>${esc(food.name)} · ${number(food.calories)} kcal</option>`)).join('');
      $content.html(`
        ${heading('MEAL PLANNER', 'Plan a week that works.', 'Add foods to a date and meal, then compare planned calories with what you logged.')}
        <div class="card-soft card-pad" style="margin-bottom:15px"><div class="week-head"><div><h2 class="section-title">Your week</h2><p class="section-subtitle" style="margin:0">${new Date(`${from}T12:00:00`).toLocaleDateString(undefined,{month:'short',day:'numeric'})} – ${new Date(`${to}T12:00:00`).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}</p></div><div class="day-nav"><button class="btn-muted week-shift" data-days="-7"><i class="bi bi-chevron-left"></i> Previous</button><button class="btn-muted week-shift" data-days="7">Next <i class="bi bi-chevron-right"></i></button></div></div></div>
        <form id="planForm" class="card-soft form-card" data-form="plan"><div class="card-heading"><div><h2 class="section-title">${editPlan ? 'Edit planned food' : 'Add a planned food'}</h2><p class="section-subtitle">Add one food at a time. Create multiple entries for a meal.</p></div>${editPlan ? '<button class="btn-muted" type="button" id="cancelPlanEdit">Cancel</button>' : ''}</div>
          <input type="hidden" name="id" value="${editPlan ? esc(editPlan.id) : ''}">
          <div class="form-grid"><div><label class="form-label">Date</label><input class="form-control" name="plan_date" type="date" required value="${editPlan ? esc(editPlan.plan_date) : from}"></div><div><label class="form-label">Meal</label><select class="form-select" name="meal_type">${['breakfast','lunch','dinner','snack'].map((type) => `<option value="${type}" ${editPlan && editPlan.meal_type === type ? 'selected' : ''}>${type}</option>`).join('')}</select></div><div><label class="form-label">Food</label><select class="form-select" name="food_id" required>${foodOptions}</select></div><div><label class="form-label">Servings</label><input class="form-control" name="quantity" type="number" min=".01" max="1000" step=".01" required value="${editPlan ? esc(editPlan.quantity) : '1'}"></div><div class="span-2"><label class="form-label">Notes <span class="subtle-note">(optional)</span></label><input class="form-control" name="notes" maxlength="300" value="${editPlan ? esc(editPlan.notes || '') : ''}"></div></div>
          <div class="form-actions"><button class="btn-green" type="submit"><i class="bi bi-check2"></i> ${editPlan ? 'Update plan' : 'Add to plan'}</button></div></form>
        <section class="card-soft card-pad"><div class="card-heading"><h2 class="section-title">Planned foods</h2><span class="subtle-note">Actual column shows logged meal total</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Date</th><th>Meal</th><th>Planned food</th><th>Actual meal</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></section>`);
    }).catch(() => {});
  }

  function renderWater(dateValue) {
    const date = dateValue || localDate();
    api('GET', `/api/water?date=${date}`).done((data) => {
      const rows = data.records.length ? data.records.map((record) => `<div class="record-row"><div><strong>${number(record.amount_ml)} ml</strong><small>${new Date(record.recorded_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</small></div><div class="row-actions"><button class="action-icon delete delete-water" title="Delete record" data-id="${record.id}"><i class="bi bi-trash3"></i></button></div></div>`).join('') : empty('bi-cup', 'No water recorded for this day yet.');
      $content.html(`
        ${heading('WATER TRACKING', 'Stay gently hydrated.', 'Track your intake and adjust your personal daily target in profile settings.')}
        <div class="two-col">
          <section class="card-soft card-pad"><div class="card-heading"><h2 class="section-title">Today's water</h2><span class="stat-icon blue"><i class="bi bi-droplet-half"></i></span></div>
            <div class="report-number">${number(data.consumed_ml)} <small>ml</small></div><div class="subtle-note" style="margin:5px 0 12px">of ${number(data.target_ml)} ml personal target · ${number(Math.max(data.target_ml - data.consumed_ml,0))} ml remaining</div>${progress(data.consumed_ml, data.target_ml, 'blue')}
            <div class="goal-row"><div class="goal-row-head"><span>Selected date</span><input id="waterDate" class="form-control date-control" type="date" value="${esc(date)}"></div></div>
            <form data-form="water" class="inline-form"><div><label class="form-label">Amount (ml)</label><input class="form-control" name="amount_ml" type="number" min="1" max="5000" value="250" required></div><div><label class="form-label">Recorded at</label><input class="form-control" name="recorded_at" type="datetime-local" value="${esc(`${date}T${String(new Date().getHours()).padStart(2,'0')}:${String(new Date().getMinutes()).padStart(2,'0')}`)}" required></div><button class="btn-green" type="submit"><i class="bi bi-plus"></i> Record water</button></form>
          </section>
          <section class="card-soft card-pad"><div class="card-heading"><h2 class="section-title">Intake history</h2><span class="subtle-note">${data.records.length} entries</span></div><div class="record-list">${rows}</div></section>
        </div>`);
    });
  }

  function renderWeight() {
    api('GET', '/api/weight').done((data) => {
      const rows = data.records.length ? data.records.map((record, index) => {
        const previous = data.records[index + 1];
        const change = previous ? Number(record.weight_kg) - Number(previous.weight_kg) : null;
        return `<div class="record-row"><div><strong>${number(record.weight_kg,1)} kg</strong><small>${new Date(`${record.recorded_on}T12:00:00`).toLocaleDateString(undefined,{weekday:'short',year:'numeric',month:'short',day:'numeric'})}${record.notes ? ` · ${esc(record.notes)}` : ''}${change === null ? '' : ` · ${change > 0 ? '+' : ''}${number(change,1)} kg vs previous`}</small></div><div class="row-actions"><button class="action-icon delete delete-weight" title="Delete measurement" data-id="${record.id}"><i class="bi bi-trash3"></i></button></div></div>`;
      }).join('') : empty('bi-person-standing', 'Your weight history will appear here after your first entry.');
      let progressText = 'Log a measurement to begin your personal history.';
      if (data.current_weight_kg !== null && data.target_weight_kg !== null) {
        const delta = Number((data.current_weight_kg - data.target_weight_kg).toFixed(1));
        progressText = delta === 0 ? 'You are at the target you set.' : `${number(Math.abs(delta),1)} kg ${delta > 0 ? 'above' : 'below'} your personal target.`;
      }
      $content.html(`
        ${heading('WEIGHT TRACKING', 'Progress, without pressure.', 'Record measurements and follow changes over time. Daily fluctuations are normal.')}
        <div class="two-col">
          <form class="card-soft form-card" data-form="weight"><h2 class="section-title">Add a measurement</h2><p class="section-subtitle">Measurements stay private to your account.</p>
            <div class="form-grid"><div><label class="form-label">Date</label><input class="form-control" name="recorded_on" type="date" required value="${localDate()}"></div><div><label class="form-label">Weight (kg)</label><input class="form-control" name="weight_kg" type="number" min="20" max="500" step=".1" required placeholder="e.g. 68.5"></div><div class="span-2"><label class="form-label">Note <span class="subtle-note">(optional)</span></label><input class="form-control" name="notes" maxlength="300" placeholder="Optional note"></div></div>
            <div class="form-actions"><button class="btn-green" type="submit"><i class="bi bi-check2"></i> Save measurement</button></div>
          </form>
          <section class="card-soft card-pad"><h2 class="section-title">Your progress</h2><div class="report-number">${data.current_weight_kg === null ? '—' : `${number(data.current_weight_kg,1)} <small>kg</small>`}</div><div class="subtle-note" style="margin:4px 0 10px">${data.target_weight_kg === null ? 'No target set yet' : `Personal target: ${number(data.target_weight_kg,1)} kg`}</div><div class="insight-box">${esc(progressText)}</div>${data.change_kg === null ? '' : `<div class="goal-row"><div class="goal-row-head"><span>Change across recorded history</span><strong>${data.change_kg > 0 ? '+' : ''}${number(data.change_kg,1)} kg</strong></div></div>`}<button class="btn-outline-green" style="margin-top:14px" data-page="goals"><i class="bi bi-bullseye"></i> Set weight goal</button></section>
        </div>
        <section class="card-soft card-pad" style="margin-top:15px"><div class="card-heading"><h2 class="section-title">Weight history</h2><span class="subtle-note">Most recent measurements first</span></div><div class="record-list">${rows}</div></section>`);
    });
  }

  function renderReports(periodValue, dateValue) {
    const period = periodValue || 'week';
    const date = dateValue || localDate();
    api('GET', `/api/reports?period=${period}&date=${date}`).done((data) => {
      const labels = [['calories','Calories','kcal'],['protein_g','Protein','g'],['carbohydrates_g','Carbohydrates','g'],['fat_g','Fat','g'],['fibre_g','Fibre','g']];
      const nutritionCards = labels.map(([key,label,unit]) => `<article class="card-soft report-card"><div class="stat-label">${label} · total</div><div class="report-number">${number(data.totals[key],1)} <small>${unit}</small></div><div class="subtle-note">Average ${number(data.averages[key],1)} ${unit} per logged day</div></article>`).join('');
      const goalComparison = labels.map(([key,label]) => `<div class="goal-row"><div class="goal-row-head"><span>${label}</span><strong>${number(data.averages[key],1)} / ${number(data.goals[key],1)}</strong></div>${progress(data.averages[key], data.goals[key])}</div>`).join('');
      const insights = data.insights.map((message) => `<div class="insight-box"><i class="bi bi-sparkle"></i> ${esc(message)}</div>`).join('');
      const weight = data.weight.change_kg === null ? 'No measurements in this period' : `${data.weight.change_kg > 0 ? '+' : ''}${number(data.weight.change_kg,1)} kg`;
      $content.html(`
        ${heading('REPORTS & INSIGHTS', 'Your patterns, at a glance.', 'A summary of records you logged. Observations are general and are not medical advice.')}
        <div class="toolbar"><select id="reportPeriod" class="form-select"><option value="day" ${period === 'day' ? 'selected' : ''}>Daily summary</option><option value="week" ${period === 'week' ? 'selected' : ''}>Weekly summary</option><option value="month" ${period === 'month' ? 'selected' : ''}>Monthly summary</option></select><input id="reportDate" class="form-control date-control" type="date" value="${esc(date)}"><span class="subtle-note">${esc(data.from)} to ${esc(data.to)} · ${data.tracked_days} meal-tracked days</span></div>
        <div class="report-grid">${nutritionCards}</div>
        <section class="card-soft card-pad" style="margin-bottom:15px"><h2 class="section-title">Average vs your daily goals</h2><p class="section-subtitle">Averages are calculated across days when you logged at least one meal.</p><div class="two-col">${goalComparison}</div></section>
        <div class="two-col">
          <section class="card-soft card-pad"><h2 class="section-title">Hydration & weight</h2>
            <div class="goal-row"><div class="goal-row-head"><span>Total water logged</span><strong>${number(data.water.total_ml)} ml</strong></div><div class="subtle-note">${number(data.water.average_ml)} ml average per water-tracked day · ${data.water.tracked_days} tracked days</div></div>
            <div class="goal-row"><div class="goal-row-head"><span>Weight change</span><strong>${esc(weight)}</strong></div>${data.weight.start_kg === null ? '' : `<div class="subtle-note">${number(data.weight.start_kg,1)} kg at start · ${number(data.weight.end_kg,1)} kg at end</div>`}</div>
          </section>
          <section class="card-soft card-pad"><h2 class="section-title">Gentle observations</h2><p class="section-subtitle">Based on your logged records and your personal goals.</p>${insights}</section>
        </div>`);
      $('#reportPeriod').on('change', function () { renderReports(this.value, $('#reportDate').val()); });
      $('#reportDate').on('change', function () { renderReports($('#reportPeriod').val(), this.value); });
    });
  }

  function renderProfile() {
    api('GET', '/api/profile').done((profile) => {
      $content.html(`
        ${heading('YOUR PROFILE', 'Your space, your preferences.', 'Keep your personal details and settings up to date.')}
        <div class="two-col">
          <form class="card-soft form-card" data-form="profile"><h2 class="section-title">Personal details</h2><p class="section-subtitle">Your information is only visible in your account.</p>
            <div class="form-grid">
              <div class="span-2"><label class="form-label">Name</label><input class="form-control" name="name" required minlength="2" maxlength="100" value="${esc(profile.name)}"></div>
              <div class="span-2"><label class="form-label">Email</label><input class="form-control" value="${esc(profile.email)}" readonly></div>
              <div><label class="form-label">Date of birth</label><input class="form-control" name="date_of_birth" type="date" value="${esc(profile.date_of_birth || '')}"></div>
              <div><label class="form-label">Height (cm)</label><input class="form-control" name="height_cm" type="number" min="50" max="260" step=".1" value="${profile.height_cm === null ? '' : esc(profile.height_cm)}"></div>
              <div><label class="form-label">Current weight (kg)</label><input class="form-control" name="current_weight_kg" type="number" min="20" max="500" step=".1" value="${profile.current_weight_kg === null ? '' : esc(profile.current_weight_kg)}"></div>
              <div><label class="form-label">Activity level</label><select class="form-select" name="activity_level">${[['sedentary','Mostly sitting'],['light','Light activity'],['moderate','Moderate activity'],['active','Active'],['very_active','Very active']].map(([value,label]) => `<option value="${value}" ${profile.activity_level === value ? 'selected' : ''}>${label}</option>`).join('')}</select></div>
              <div class="span-2"><label class="form-label">Dietary preferences</label><input class="form-control" name="dietary_preferences" maxlength="255" value="${esc(profile.dietary_preferences || '')}" placeholder="e.g. vegetarian, halal, allergies"></div>
              <div class="span-2"><label class="form-label">Daily water target (ml)</label><input class="form-control" name="water_target_ml" type="number" min="250" max="10000" step="50" required value="${esc(profile.water_target_ml)}"><div class="form-text">Set a personal tracking target, not a medical prescription.</div></div>
            </div><div class="form-actions"><button class="btn-green" type="submit"><i class="bi bi-check2"></i> Save profile</button></div>
          </form>
          <form class="card-soft form-card" data-form="password"><h2 class="section-title">Change password</h2><p class="section-subtitle">Use at least 8 characters for your new password.</p>
            <div class="mb-3"><label class="form-label">Current password</label><input class="form-control" name="current_password" type="password" autocomplete="current-password" required></div>
            <div class="mb-3"><label class="form-label">New password</label><input class="form-control" name="new_password" type="password" minlength="8" maxlength="72" autocomplete="new-password" required></div>
            <div class="mb-3"><label class="form-label">Confirm new password</label><input class="form-control" name="confirm_password" type="password" minlength="8" maxlength="72" autocomplete="new-password" required></div>
            <button class="btn-green" type="submit"><i class="bi bi-lock"></i> Change password</button>
          </form>
        </div>
        <div class="insight-box" style="margin-top:15px"><i class="bi bi-shield-check"></i> Every record in your account is private. Your entries are not shared with other users.</div>`);
    });
  }

  function debounce(callback, wait) {
    let timer;
    return function () {
      clearTimeout(timer);
      timer = setTimeout(callback, wait);
    };
  }

  function formValues(form) {
    return Object.fromEntries(new FormData(form).entries());
  }

  function formNumber(value) {
    return value === '' ? null : Number(value);
  }

  function submitForm($form) {
    const form = $form[0];
    const values = formValues(form);
    const $button = $form.find('[type="submit"]').prop('disabled', true);
    const original = $button.html();
    $button.html('<span class="spinner-border spinner-border-sm"></span> Saving…');
    let operation;

    switch ($form.data('form')) {
      case 'food': {
        const id = values.id;
        delete values.id;
        ['serving_quantity','calories','protein_g','carbohydrates_g','fat_g','fibre_g'].forEach((key) => { values[key] = Number(values[key]); });
        operation = api(id ? 'PUT' : 'POST', id ? `/api/foods/${id}` : '/api/foods', values).then((result) => {
          toast(result.message);
          renderFoods();
        });
        break;
      }
      case 'meal': {
        values.id = values.id || '';
        values.entries = [];
        $form.find('.item-row').each(function () {
          const foodId = $(this).find('.entry-food').val();
          const quantity = Number($(this).find('.entry-quantity').val());
          if (foodId) values.entries.push({ food_id: Number(foodId), quantity });
        });
        if (!values.entries.length) {
          toast('Add at least one food to your meal.', true);
          operation = Promise.reject(new Error('Choose a meal food.'));
          break;
        }
        const id = values.id;
        delete values.id;
        operation = api(id ? 'PUT' : 'POST', id ? `/api/meals/${id}` : '/api/meals', values).then((result) => {
          toast(result.message);
          renderMeals(values.meal_date);
        });
        break;
      }
      case 'goals': {
        ['calories','protein_g','carbohydrates_g','fat_g','fibre_g'].forEach((key) => { values[key] = Number(values[key]); });
        values.target_weight_kg = formNumber(values.target_weight_kg);
        operation = api('PUT', '/api/goals', values).then((result) => { toast(result.message); renderGoals(); });
        break;
      }
      case 'plan': {
        const id = values.id;
        delete values.id;
        values.food_id = Number(values.food_id);
        values.quantity = Number(values.quantity);
        operation = api(id ? 'PUT' : 'POST', id ? `/api/plans/${id}` : '/api/plans', values).then((result) => {
          toast(result.message);
          renderPlans(weekStart(values.plan_date));
        });
        break;
      }
      case 'water': {
        values.amount_ml = Number(values.amount_ml);
        operation = api('POST', '/api/water', values).then((result) => { toast(result.message); renderWater($('#waterDate').val() || localDate()); });
        break;
      }
      case 'weight': {
        values.weight_kg = Number(values.weight_kg);
        operation = api('POST', '/api/weight', values).then((result) => { toast(result.message); renderWeight(); });
        break;
      }
      case 'profile': {
        values.height_cm = formNumber(values.height_cm);
        values.current_weight_kg = formNumber(values.current_weight_kg);
        values.water_target_ml = Number(values.water_target_ml);
        operation = api('PUT', '/api/profile', values).then((result) => {
          toast(result.message);
          $('.profile-name strong').text(values.name);
          $('.avatar').text(values.name.slice(0, 1).toUpperCase());
          renderProfile();
        });
        break;
      }
      case 'password': {
        if (values.new_password !== values.confirm_password) {
          toast('Your new password entries do not match.', true);
          operation = Promise.reject(new Error('Passwords do not match.'));
          break;
        }
        delete values.confirm_password;
        operation = api('PUT', '/api/password', values).then((result) => { toast(result.message); renderProfile(); });
        break;
      }
      default:
        operation = Promise.resolve();
    }

    Promise.resolve(operation).catch(() => {}).finally(() => {
      if ($button.closest('body').length) $button.prop('disabled', false).html(original);
    });
  }

  $(document).on('click', '[data-page]', function () {
    loadPage($(this).data('page'));
  });
  $(document).on('click', '[data-retry]', () => loadPage(activePage));

  $('#mobileMenu').on('click', () => {
    $('#sidebar').addClass('open');
    $('#sidebarScrim').addClass('visible');
  });
  $('#sidebarScrim').on('click', () => {
    $('#sidebar').removeClass('open');
    $('#sidebarScrim').removeClass('visible');
  });

  $(document).on('click', '[data-scroll]', function () {
    const selector = $(this).data('scroll');
    const $target = $(selector);
    if ($target.length) $target[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  $(document).on('submit', 'form[data-form]', function (event) {
    event.preventDefault();
    if (this.reportValidity()) submitForm($(this));
  });

  $(document).on('click', '#resetFoodForm', clearFoodForm);
  $(document).on('click', '.edit-food', function () {
    const food = JSON.parse($(this).attr('data-record'));
    const form = $('#foodForm')[0];
    Object.keys(food).forEach((key) => {
      if (form.elements[key]) form.elements[key].value = food[key];
    });
    $('#foodFormTitle').text('Edit your custom food');
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  $(document).on('click', '.delete-food', function () {
    const id = $(this).data('id');
    if (confirm('Delete this custom food? Foods used in saved meals or plans cannot be deleted.')) {
      api('DELETE', `/api/foods/${id}`).done((result) => { toast(result.message); renderFoods(); });
    }
  });

  $(document).on('change', '#mealDate', function () { renderMeals(this.value); });
  $(document).on('click', '#todayMeals', () => renderMeals(localDate()));
  $(document).on('click', '#addMealItem', () => $('#mealEntries').append(mealEntryRow(null)));
  $(document).on('click', '.remove-item', function () {
    const rows = $('#mealEntries .item-row');
    if (rows.length === 1) {
      $(this).closest('.item-row').find('.entry-food').val('');
      $(this).closest('.item-row').find('.entry-quantity').val('1');
    } else {
      $(this).closest('.item-row').remove();
    }
  });
  $(document).on('click', '.edit-meal', function () {
    const meal = JSON.parse($(this).attr('data-record'));
    renderMeals(meal.meal_date, meal);
    setTimeout(() => document.getElementById('mealForm').scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
  });
  $(document).on('click', '#cancelMealEdit', function () { renderMeals($('#mealDate').val()); });
  $(document).on('click', '.delete-meal', function () {
    const id = $(this).data('id');
    if (confirm('Delete this meal and its food entries?')) {
      api('DELETE', `/api/meals/${id}`).done((result) => { toast(result.message); renderMeals($('#mealDate').val()); });
    }
  });

  $(document).on('click', '.week-shift', function () {
    renderPlans(shiftDate(currentPlanFrom, Number($(this).data('days'))));
  });
  $(document).on('click', '.edit-plan', function () {
    const plan = JSON.parse($(this).attr('data-record'));
    renderPlans(weekStart(plan.plan_date), plan);
    setTimeout(() => document.getElementById('planForm').scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
  });
  $(document).on('click', '#cancelPlanEdit', () => renderPlans(currentPlanFrom));
  $(document).on('click', '.delete-plan', function () {
    const id = $(this).data('id');
    if (confirm('Delete this planned food?')) {
      api('DELETE', `/api/plans/${id}`).done((result) => { toast(result.message); renderPlans(currentPlanFrom); });
    }
  });
  $(document).on('change', '#waterDate', function () { renderWater(this.value); });
  $(document).on('click', '.delete-water', function () {
    const id = $(this).data('id');
    if (confirm('Delete this water record?')) {
      api('DELETE', `/api/water/${id}`).done((result) => { toast(result.message); renderWater($('#waterDate').val() || localDate()); });
    }
  });
  $(document).on('click', '.delete-weight', function () {
    const id = $(this).data('id');
    if (confirm('Delete this weight measurement?')) {
      api('DELETE', `/api/weight/${id}`).done((result) => { toast(result.message); renderWeight(); });
    }
  });

  window.sndmsUserName = document.querySelector('.profile-name strong') ? document.querySelector('.profile-name strong').textContent.trim() : 'there';
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) window.location.reload();
  });
  loadPage('dashboard');
})(jQuery);
