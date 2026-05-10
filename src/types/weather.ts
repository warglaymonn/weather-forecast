export interface GeoResult {
  lat: number;
  lon: number;
  name: string;
  country: string;
  local_names?: { ja?: string; [key: string]: string | undefined };
}

export interface ForecastItem {
  dt: number;
  dt_txt: string;
  main: {
    temp: number;
    temp_min: number;
    temp_max: number;
    humidity: number;
    feels_like: number;
  };
  weather: Array<{
    id: number;
    main: string;
    description: string;
    icon: string;
  }>;
  pop: number;
  rain?: { "3h"?: number };
  snow?: { "3h"?: number };
}

export interface CurrentWeather {
  name: string;
  main: {
    temp: number;
    temp_min: number;
    temp_max: number;
    humidity: number;
    feels_like: number;
  };
  weather: Array<{
    id: number;
    main: string;
    description: string;
    icon: string;
  }>;
  dt: number;
}

export interface ForecastData {
  list: ForecastItem[];
  city: {
    name: string;
    country: string;
  };
}

export interface WeatherApiResponse {
  current: CurrentWeather;
  forecast: ForecastData;
  error?: string;
}

export interface DayWeatherData {
  maxTemp: number;
  minTemp: number;
  humidity: number;
  pop: number;
  weather: {
    id: number;
    main: string;
    description: string;
    icon: string;
  };
  hourly: ForecastItem[];
  currentTemp?: number;
}
