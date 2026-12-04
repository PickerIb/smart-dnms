const reportService = require('../services/reportService');
const { today, isDate } = require('../services/dateService');

function report(req, res) {
  const period = req.query.period || 'week';
  const date = req.query.date || today();
  if (!['day', 'week', 'month'].includes(period) || !isDate(date)) {
    return res.status(422).json({ error: 'Choose a valid report period and date.' });
  }
  const parsed = new Date(`${date}T00:00:00`);
  let from = date;
  let to = date;
  if (period === 'week') {
    const day = (parsed.getDay() + 6) % 7;
    parsed.setDate(parsed.getDate() - day);
    from = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
    parsed.setDate(parsed.getDate() + 6);
    to = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
  } else if (period === 'month') {
    from = `${date.slice(0, 7)}-01`;
    const end = new Date(parsed.getFullYear(), parsed.getMonth() + 1, 0);
    to = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`;
  }

  reportService.getRangeData(req.session.user.id, from, to, (error, summary) => {
    if (error) {
      console.error('Nutrition report query error:', error.message);
      return res.status(500).json({ error: 'Could not generate this report.' });
    }
    const daysInPeriod = period === 'day' ? 1 : period === 'week' ? 7 : new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)), 0).getDate();
    const trackedDays = summary.days.nutrition;
    const average = (field) => trackedDays ? Number((summary.nutrition[field] / trackedDays).toFixed(1)) : 0;
    const insights = [];
    if (!trackedDays) {
      insights.push('No meals were logged in this period yet. Add a meal to start seeing nutrition patterns.');
    } else {
      if (summary.nutrition.fibre_g / trackedDays < summary.targets.fibre_g * 0.75) {
        insights.push('Your logged fibre average was below three-quarters of your current daily target. Consider adding fibre-rich foods that fit your preferences.');
      }
      if (summary.nutrition.protein_g / trackedDays < summary.targets.protein_g * 0.75) {
        insights.push('Your logged protein average was below three-quarters of your current daily target.');
      }
      if (summary.days.water && summary.water.amount_ml / summary.days.water < summary.targets.water_target_ml * 0.75) {
        insights.push('Your logged water average was below three-quarters of your current water target.');
      }
      if (!insights.length) insights.push('Your logged nutrient averages were generally close to your current targets during this period.');
    }
    res.json({
      period, from, to, days_in_period: daysInPeriod,
      totals: summary.nutrition,
      averages: {
        calories: average('calories'),
        protein_g: average('protein_g'),
        carbohydrates_g: average('carbohydrates_g'),
        fat_g: average('fat_g'),
        fibre_g: average('fibre_g')
      },
      water: {
        total_ml: summary.water.amount_ml,
        average_ml: summary.days.water ? Math.round(summary.water.amount_ml / summary.days.water) : 0,
        tracked_days: summary.days.water
      },
      weight: {
        start_kg: summary.weight.start_weight_kg === null ? null : Number(summary.weight.start_weight_kg),
        end_kg: summary.weight.end_weight_kg === null ? null : Number(summary.weight.end_weight_kg),
        change_kg: summary.weight.start_weight_kg === null || summary.weight.end_weight_kg === null
          ? null
          : Number((Number(summary.weight.end_weight_kg) - Number(summary.weight.start_weight_kg)).toFixed(2))
      },
      goals: summary.targets,
      tracked_days: trackedDays,
      insights
    });
  });
}

module.exports = { report };
