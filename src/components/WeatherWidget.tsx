import React, { useState, useEffect } from 'react';
import { Cloud, Sun, CloudRain, Snowflake, CloudLightning, Wind, MapPin, RefreshCw, CloudSun, Moon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface WeatherData {
  temp: number;
  condition: string;
  location: string;
  humidity: number;
  windSpeed: number;
  forecast: {
    day: string;
    temp: number;
    condition: string;
  }[];
}

const getWeatherIcon = (condition: string, size = 24) => {
  const iconClass = `w-${size === 24 ? 6 : size === 32 ? 8 : 5} h-${size === 24 ? 6 : size === 32 ? 8 : 5}`;
  switch (condition.toLowerCase()) {
    case 'sunny':
    case 'clear':
      return <Sun className={cn(iconClass, "text-ios-yellow")} />;
    case 'cloudy':
    case 'overcast':
      return <Cloud className={cn(iconClass, "text-muted-foreground")} />;
    case 'partly cloudy':
      return <CloudSun className={cn(iconClass, "text-ios-yellow")} />;
    case 'rainy':
    case 'rain':
      return <CloudRain className={cn(iconClass, "text-ios-blue")} />;
    case 'snowy':
    case 'snow':
      return <Snowflake className={cn(iconClass, "text-ios-teal")} />;
    case 'stormy':
    case 'thunderstorm':
      return <CloudLightning className={cn(iconClass, "text-ios-purple")} />;
    case 'windy':
      return <Wind className={cn(iconClass, "text-muted-foreground")} />;
    default:
      return <CloudSun className={cn(iconClass, "text-ios-yellow")} />;
  }
};

// Simulate weather data - in production, you'd use a real API
const generateMockWeather = (location: string): WeatherData => {
  const conditions = ['Sunny', 'Partly Cloudy', 'Cloudy', 'Rainy', 'Clear'];
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  
  return {
    temp: Math.floor(Math.random() * 20) + 15,
    condition: conditions[Math.floor(Math.random() * conditions.length)],
    location,
    humidity: Math.floor(Math.random() * 40) + 40,
    windSpeed: Math.floor(Math.random() * 20) + 5,
    forecast: days.map(day => ({
      day,
      temp: Math.floor(Math.random() * 20) + 12,
      condition: conditions[Math.floor(Math.random() * conditions.length)],
    })),
  };
};

export function WeatherWidget() {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [locationError, setLocationError] = useState(false);

  const fetchWeather = async (lat?: number, lon?: number) => {
    setLoading(true);
    try {
      // Try to get location name from coordinates (simplified)
      let locationName = 'Your Location';
      
      if (lat && lon) {
        // In production, use reverse geocoding API
        locationName = 'Current Location';
      }
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const mockWeather = generateMockWeather(locationName);
      setWeather(mockWeather);
      setLocationError(false);
    } catch (error) {
      setLocationError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          fetchWeather(position.coords.latitude, position.coords.longitude);
        },
        () => {
          // Fallback if geolocation is denied
          fetchWeather();
        }
      );
    } else {
      fetchWeather();
    }
  }, []);

  const handleRefresh = () => {
    fetchWeather();
  };

  if (loading) {
    return (
      <div className="ios-card p-4 animate-pulse">
        <div className="flex items-center justify-center h-32">
          <RefreshCw className="w-6 h-6 text-muted-foreground animate-spin" />
        </div>
      </div>
    );
  }

  if (locationError || !weather) {
    return (
      <div className="ios-card p-4">
        <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
          <Cloud className="w-8 h-8 mb-2" />
          <p className="text-sm">Unable to load weather</p>
          <button 
            onClick={handleRefresh}
            className="mt-2 text-xs text-primary hover:underline"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="ios-card p-4 animate-fade-in">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <MapPin className="w-3.5 h-3.5" />
          <span className="text-xs font-medium">{weather.location}</span>
        </div>
        <button 
          onClick={handleRefresh}
          className="p-1.5 rounded-lg hover:bg-accent transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
      </div>

      {/* Current Weather */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-ios-blue/20 to-ios-teal/20 flex items-center justify-center">
            {getWeatherIcon(weather.condition, 32)}
          </div>
          <div>
            <div className="text-3xl font-bold text-foreground">{weather.temp}°</div>
            <div className="text-sm text-muted-foreground">{weather.condition}</div>
          </div>
        </div>
        <div className="text-right text-xs text-muted-foreground space-y-1">
          <div>Humidity: {weather.humidity}%</div>
          <div>Wind: {weather.windSpeed} km/h</div>
        </div>
      </div>

      {/* 5-day Forecast */}
      <div className="pt-3 border-t border-border">
        <div className="grid grid-cols-5 gap-1">
          {weather.forecast.map((day, index) => (
            <div key={index} className="flex flex-col items-center p-2 rounded-xl hover:bg-accent/50 transition-colors">
              <span className="text-xs text-muted-foreground mb-1">{day.day}</span>
              {getWeatherIcon(day.condition, 20)}
              <span className="text-xs font-medium text-foreground mt-1">{day.temp}°</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
