// Fetch farm weather advisory from Open-Meteo (free, no API key) with graceful fallback
const WEATHER_CODES = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  51: 'Light drizzle',
  61: 'Light rain',
  63: 'Moderate rain',
  80: 'Rain showers',
  95: 'Thunderstorm'
};

// @desc    Get farm weather advisory for coordinates (defaults to Nashik agricultural belt)
// @route   GET /api/weather
// @access  Private
export const getWeatherAdvisory = async (req, res) => {
  const lat = req.query.lat || '19.9975';
  const lon = req.query.lon || '73.7898';

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
      lat
    )}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`;

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`Open-Meteo returned ${response.status}`);
    }

    const json = await response.json();
    const current = json.current || {};
    const code = current.weather_code ?? 0;

    return res.json({
      success: true,
      message: 'Weather advisory fetched successfully',
      data: {
        available: true,
        temperatureC: current.temperature_2m,
        humidityPercent: current.relative_humidity_2m,
        windKmh: current.wind_speed_10m,
        condition: WEATHER_CODES[code] || 'Fair weather',
        advisory:
          code >= 61
            ? 'Rain expected — pause pesticide spraying and ensure field drainage.'
            : 'Favorable field conditions for harvesting and market dispatch.'
      }
    });
  } catch {
    // Graceful offline fallback per requirement
    return res.json({
      success: true,
      message: 'Weather service unavailable; showing offline advisory',
      data: {
        available: false,
        temperatureC: null,
        humidityPercent: null,
        windKmh: null,
        condition: 'Advisory Unavailable',
        advisory: 'Live weather feed is currently offline. Plan irrigation based on local soil moisture.'
      }
    });
  }
};
