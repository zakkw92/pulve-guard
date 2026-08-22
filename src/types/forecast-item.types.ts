export interface WeatherCondition {
	id: number;
	main: string;
	description: string;
	icon: string;
}

export interface WeatherMain {
	temp: number;
	feels_like: number;
	temp_min: number;
	temp_max: number;
	pressure: number;
	sea_level?: number;
	grnd_level?: number;
	humidity: number;
	temp_kf?: number;
	dew_point?: number;
}

export interface WeatherClouds {
	all: number;
}

export interface WeatherWind {
	speed: number;
	deg?: number;
	gust?: number;
}

export interface WeatherSys {
	pod?: "d" | "n" | string;
}

export interface ForecastItem {
	dt: number;
	main: WeatherMain;
	weather: WeatherCondition[];
	clouds?: WeatherClouds;
	wind?: WeatherWind;
	visibility?: number;
	pop?: number;
	sys?: WeatherSys;
	dt_txt?: string;
}
