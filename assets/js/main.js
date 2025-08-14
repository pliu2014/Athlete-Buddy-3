
        // ===== CONSTANTS AND CONFIGURATION =====
        const CONFIG = {
            WEATHER_API: 'https://api.open-meteo.com/v1/forecast',
            AIR_QUALITY_API: 'https://air-quality-api.open-meteo.com/v1/air-quality',
            GEOCODING_API: 'https://geocoding-api.open-meteo.com/v1/search',
            REVERSE_GEOCODING_API: 'https://api.bigdatacloud.net/data/reverse-geocode-client',
            GOOGLE_CLIENT_ID: 'YOUR_GOOGLE_CLIENT_ID_HERE',
            ERROR_DISPLAY_TIME: 5000,
            WELCOME_MESSAGE_TIME: 3000,
            FIREBASE: {
                apiKey: 'AIzaSyAQ5QJ6w2K758An3WQApKsdEOe9wxdYPsk',
                authDomain: 'athlete-budd.firebaseapp.com',
                projectId: 'athlete-budd'
            }
        };

        const DEFAULT_SETTINGS = {
            tempMin: 65,
            tempMax: 85,
            windMin: 0,
            windMax: 15,
            precip: 10,
            duration: 2
        };

        // ===== GLOBAL STATE =====
        let appState = {
            currentUser: null,
            globalWeatherData: null,
            isLoading: false,
            initialized: false,
            slidersHidden: true,
            selectedWaterLocation: null, // { name, latitude, longitude }
            waterData: null,
            db: null
        };

        // ===== DOM ELEMENT CACHE =====
        const elements = {};

        function cacheElements() {
            const elementIds = [
                'loading', 'weatherInfo', 'hourlyForecast', 'dailyForecast', 
                'settingsPanel', 'errorMessage',
                'cityInput', 'temperature', 'description', 'weatherIcon',
                'feelsLike', 'humidity', 'windCombined', 'visibility', 'airQuality',
                'uvIndex', 'precipitation', 'hourlyChartContainer', 'hourlyChart', 'dailyContainer', 'tempMin',
                'tempMax', 'windSlider', 'precipSlider', 'durationSlider',
                'assessmentContent', 'signInContainer', 'userInfo',
                'userAvatar', 'userName', 'customSignInBtn',
                'hamburgerMenu', 'hamburgerDropdown', 'signInModal', 'clearBtn',
                'currentCity', 'localTime'
            ];

            elementIds.forEach(id => {
                elements[id] = document.getElementById(id);
            });
        }

        // ===== UTILITY FUNCTIONS =====
        function getCurrentTimeInTimezone(timezone) {
            const now = new Date();
            return new Date(now.toLocaleString("en-US", {timeZone: timezone}));
        }

        function safeGetElement(id) {
            if (!elements[id]) {
                // Attempt to lazy-resolve after dynamic includes
                const el = document.getElementById(id);
                if (el) {
                    elements[id] = el;
                    return el;
                }
                console.warn(`Element with id '${id}' not found`);
                return null;
            }
            return elements[id];
        }

        function debounce(func, wait) {
            let timeout;
            return function executedFunction(...args) {
                const later = () => {
                    clearTimeout(timeout);
                    func(...args);
                };
                clearTimeout(timeout);
                timeout = setTimeout(later, wait);
            };
        }

        function showError(message) {
            const errorElement = safeGetElement('errorMessage');
            if (!errorElement) return;

            errorElement.textContent = message;
            errorElement.style.display = 'block';
            errorElement.style.padding = '15px';
            errorElement.style.marginTop = '10px';
            errorElement.style.backgroundColor = 'rgba(231, 76, 60, 0.1)';
            errorElement.style.border = '1px solid rgba(231, 76, 60, 0.3)';
            errorElement.style.borderRadius = '8px';
            errorElement.style.color = '#c0392b';
            
            hideLoading();
            hideWeatherSections();
            
            setTimeout(() => {
                if (errorElement) errorElement.style.display = 'none';
            }, CONFIG.ERROR_DISPLAY_TIME);
        }

        function showLoading() {
            appState.isLoading = true;
            const loadingEl = safeGetElement('loading');
            if (loadingEl) loadingEl.style.display = 'block';
            
            hideWeatherSections();
            
            const errorEl = safeGetElement('errorMessage');
            if (errorEl) errorEl.style.display = 'none';
            

        }

        function hideLoading() {
            appState.isLoading = false;
            const loadingEl = safeGetElement('loading');
            if (loadingEl) loadingEl.style.display = 'none';
        }

        function hideWeatherSections() {
            const sections = ['weatherInfo', 'hourlyForecast', 'dailyForecast', 'settingsPanel'];
            sections.forEach(section => {
                const el = safeGetElement(section);
                if (el) el.classList.remove('show');
            });
        }

        function showWeatherSections() {
            const sections = ['weatherInfo', 'settingsPanel'];
            sections.forEach(section => {
                const el = safeGetElement(section);
                if (el) el.classList.add('show');
            });
        }

        function toggleHamburgerMenu() {
            const dropdown = safeGetElement('hamburgerDropdown');
            const hamburgerMenu = safeGetElement('hamburgerMenu');
            
            if (dropdown && hamburgerMenu) {
                dropdown.classList.toggle('show');
                hamburgerMenu.classList.toggle('active');
            }
        }

        function showSettings() {
            const settingsPanel = safeGetElement('settingsPanel');
            const dropdown = safeGetElement('hamburgerDropdown');
            const hamburgerMenu = safeGetElement('hamburgerMenu');
            
            if (settingsPanel) {
                settingsPanel.classList.add('show');
            }
            if (dropdown) {
                dropdown.classList.remove('show');
            }
            if (hamburgerMenu) {
                hamburgerMenu.classList.remove('active');
            }
        }

        function reportBug() {
            const dropdown = safeGetElement('hamburgerDropdown');
            const hamburgerMenu = safeGetElement('hamburgerMenu');
            
            if (dropdown) {
                dropdown.classList.remove('show');
            }
            if (hamburgerMenu) {
                hamburgerMenu.classList.remove('active');
            }
            
            // Open bug report in new tab
            window.open('mailto:bugs@athletesbuddy.com?subject=Bug Report - Athlete\'s Buddy&body=Please describe the bug you encountered:', '_blank');
        }

        function requestFeature() {
            const dropdown = safeGetElement('hamburgerDropdown');
            const hamburgerMenu = safeGetElement('hamburgerMenu');
            
            if (dropdown) {
                dropdown.classList.remove('show');
            }
            if (hamburgerMenu) {
                hamburgerMenu.classList.remove('active');
            }
            
            // Open feature request in new tab
            window.open('mailto:features@athletesbuddy.com?subject=Feature Request - Athlete\'s Buddy&body=Please describe the feature you would like to see:', '_blank');
        }

        function showAbout() {
            const dropdown = safeGetElement('hamburgerDropdown');
            const hamburgerMenu = safeGetElement('hamburgerMenu');
            
            if (dropdown) {
                dropdown.classList.remove('show');
            }
            if (hamburgerMenu) {
                hamburgerMenu.classList.remove('active');
            }
            
            // Show about dialog
            alert('🏃 Athlete\'s Buddy\n\nVersion: 1.0.0\n\nA weather app designed specifically for athletes and outdoor enthusiasts.\n\nFeatures:\n• Real-time weather data\n• Ideal riding conditions assessment\n• Hourly and daily forecasts\n• Customizable weather preferences\n• Trail conditions analysis\n\nBuilt with ❤️ for the athletic community.');
        }

        function clearAndReset() {
            // Clear the city input
            const cityInput = safeGetElement('cityInput');
            if (cityInput) {
                cityInput.value = '';
            }

            // Clear weather data
            appState.globalWeatherData = null;

            // Hide all weather sections
            hideWeatherSections();

            // Clear weather display elements
            const elementsToClear = [
                'temperature', 'description', 'weatherIcon',
                'feelsLike', 'humidity', 'windCombined', 'visibility', 
                'airQuality', 'precipitation', 'hourlyContainer', 'dailyContainer',
                'assessmentResult'
            ];

            elementsToClear.forEach(id => {
                const element = safeGetElement(id);
                if (element) {
                    element.innerHTML = '';
                }
            });

            // Hide loading and error messages
            const loadingEl = safeGetElement('loading');
            const errorEl = safeGetElement('errorMessage');
            if (loadingEl) loadingEl.style.display = 'none';
            if (errorEl) errorEl.style.display = 'none';

            // Reset day selector
            const daySelector = safeGetElement('daySelector');
            const refreshBtn = safeGetElement('refreshAssessment');
            if (daySelector) {
                daySelector.style.display = 'none';
                daySelector.classList.remove('show');
            }
            if (refreshBtn) refreshBtn.style.display = 'none';

            // Reset settings panel to default
            resetToDefaultSettings();

            // Focus on the city input for new search
            if (cityInput) {
                cityInput.focus();
            }

            console.log('App reset to initial state');
        }

        // Sign In Modal Functions
        function showSignInModal() {
            const modal = safeGetElement('signInModal');
            if (modal) {
                modal.style.display = 'block';
                document.body.style.overflow = 'hidden';
            }
        }

        function hideSignInModal() {
            const modal = safeGetElement('signInModal');
            if (modal) {
                modal.style.display = 'none';
                document.body.style.overflow = 'auto';
            }
        }

        function signInWithGoogle() {
            hideSignInModal();
            // Initialize Google Sign-In
            initializeGoogleSignIn();
            console.log('Google sign-in initiated');
        }

        function signInWithFacebook() {
            hideSignInModal();
            // Facebook sign-in implementation would go here
            alert('Facebook sign-in coming soon!');
            console.log('Facebook sign-in initiated');
        }

        function signInWithEmail() {
            hideSignInModal();
            // Email sign-in implementation would go here
            alert('Email sign-in coming soon!');
            console.log('Email sign-in initiated');
        }

        function showPrivacyPolicy() {
            alert('Privacy Policy\n\nWe respect your privacy and protect your personal information. Your weather preferences and location data are stored locally and are not shared with third parties.');
        }

        function showTermsOfService() {
            alert('Terms of Service\n\nBy using Athlete\'s Buddy, you agree to use the service responsibly and not to misuse the weather data or features provided.');
        }

        // ===== WEATHER API FUNCTIONS =====
        function getWeatherDescription(code) {
            const descriptions = {
                0: 'clear sky',
                1: 'mainly clear',
                2: 'partly cloudy',
                3: 'overcast',
                45: 'foggy',
                48: 'depositing rime fog',
                51: 'light drizzle',
                53: 'moderate drizzle',
                55: 'dense drizzle',
                56: 'light freezing drizzle',
                57: 'dense freezing drizzle',
                61: 'slight rain',
                63: 'moderate rain',
                65: 'heavy rain',
                66: 'light freezing rain',
                67: 'heavy freezing rain',
                71: 'slight snow fall',
                73: 'moderate snow fall',
                75: 'heavy snow fall',
                77: 'snow grains',
                80: 'slight rain showers',
                81: 'moderate rain showers',
                82: 'violent rain showers',
                85: 'slight snow showers',
                86: 'heavy snow showers',
                95: 'thunderstorm',
                96: 'thunderstorm with slight hail',
                99: 'thunderstorm with heavy hail'
            };
            return descriptions[code] || 'unknown';
        }

        function getWeatherIcon(code, isDay = true) {
            const icons = {
                0: isDay ? '☀️' : '🌙', // Clear sky
                1: isDay ? '🌤️' : '☁️', // Mainly clear
                2: isDay ? '⛅' : '☁️', // Partly cloudy
                3: '☁️', // Overcast
                45: '🌫️', // Foggy
                48: '🌫️', // Depositing rime fog
                51: '🌦️', // Light drizzle
                53: '🌦️', // Moderate drizzle
                55: '🌧️', // Dense drizzle
                56: '🌧️', // Light freezing drizzle
                57: '🌧️', // Dense freezing drizzle
                61: '🌧️', // Slight rain
                63: '🌧️', // Moderate rain
                65: '🌧️', // Heavy rain
                66: '🌧️', // Light freezing rain
                67: '🌧️', // Heavy freezing rain
                71: '🌨️', // Slight snow fall
                73: '🌨️', // Moderate snow fall
                75: '🌨️', // Heavy snow fall
                77: '🌨️', // Snow grains
                80: '🌦️', // Slight rain showers
                81: '🌧️', // Moderate rain showers
                82: '🌧️', // Violent rain showers
                85: '🌨️', // Slight snow showers
                86: '🌨️', // Heavy snow showers
                95: '⛈️', // Thunderstorm
                96: '⛈️', // Thunderstorm with slight hail
                99: '⛈️'  // Thunderstorm with heavy hail
            };
            return icons[code] || '☀️';
        }

        function getWindDirection(degrees) {
            const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
            const index = Math.round(degrees / 22.5) % 16;
            return {
                cardinal: directions[index],
                degrees: Math.round(degrees)
            };
        }

        async function fetchWithErrorHandling(url, errorMessage) {
            try {
                const response = await fetch(url);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                return await response.json();
            } catch (error) {
                console.error(`${errorMessage}:`, error);
                throw new Error(errorMessage);
            }
        }

        // ===== WEATHER DISPLAY FUNCTIONS =====
        function displayWeather(data) {
            if (!data || !data.main) {
                showError('Invalid weather data received');
                return;
            }

            try {
                updateWeatherDisplay(data);
                showWeatherSections();
                hideLoading();
                
                if (data.hourly) displayHourlyForecast(data.hourly, data.timezone);
                if (data.daily) displayDailyForecast(data.daily);
                
                assessCurrentWeather(data);
            } catch (error) {
                console.error('Error displaying weather:', error);
                showError('Failed to display weather data');
            }
        }

        function updateWeatherDisplay(data) {
            const windDir = getWindDirection(data.wind.direction);
            const speed = Math.round(data.wind.speed);
            
            // Update city name display
            const currentCityEl = safeGetElement('currentCity');
            if (currentCityEl) {
                const nameToShow = data.displayName || data.name || '';
                if (nameToShow) currentCityEl.textContent = nameToShow;
            }
            
            // Update local time display
            updateLocalTime(data.timezone);
            
            const isMetric = (localStorage.getItem('units') || 'imperial') === 'metric';
            const tempUnitLabel = isMetric ? '°C' : '°F';
            const updates = {
                temperature: `${Math.round(data.main.temp)}${tempUnitLabel}`,
                description: data.weather[0].description,
                weatherIcon: data.weather[0].icon,
                feelsLike: `${Math.round(data.main.feels_like)}${tempUnitLabel}`,
                humidity: `${data.main.humidity}%`,
                precipitation: formatPrecipitation(data.hourly, data.timezone)
            };

            Object.entries(updates).forEach(([key, value]) => {
                const el = safeGetElement(key);
                if (el) el.textContent = value;
            });

            // Handle visibility separately since it needs HTML
            formatVisibility(data.visibility);

            // Special handling for wind display
            const windEl = safeGetElement('windCombined');
            if (windEl) {
                windEl.innerHTML = `
                    <div class="wind-arrow" style="transform: rotate(${windDir.degrees}deg)">↑</div>
                    <div>
                        <span class="wind-speed">${speed} ${data.wind.unit || (isMetric ? 'km/h' : 'mph')}</span><br>
                        <span class="wind-cardinal">${windDir.cardinal}</span>
                    </div>
                `;
            }

            // Air quality display
            updateAirQualityDisplay(data.airQuality);
            
            // UV index display
            updateUVIndexDisplay(data);
        }

        function formatVisibility(visibility) {
            const visibilityEl = safeGetElement('visibility');
            if (!visibilityEl) return 'Unknown';

            let icon, text, className, tooltip;
            
            if (visibility >= 10) {
                icon = '';
                text = 'Excellent';
                className = 'visibility-good';
                tooltip = 'Visibility ≥10 miles: Perfect conditions for outdoor activities';
            } else if (visibility >= 5) {
                icon = '';
                text = 'Good';
                className = 'visibility-good';
                tooltip = 'Visibility 5-10 miles: Good conditions for most activities';
            } else if (visibility >= 2) {
                icon = '';
                text = 'Moderate';
                className = 'visibility-moderate';
                tooltip = 'Visibility 2-5 miles: Exercise caution, may affect some activities';
            } else if (visibility >= 1) {
                icon = '';
                text = 'Poor';
                className = 'visibility-poor';
                tooltip = 'Visibility 1-2 miles: Poor conditions, limit outdoor activities';
            } else {
                icon = '';
                text = 'Very Poor';
                className = 'visibility-poor';
                tooltip = 'Visibility <1 mile: Dangerous conditions, avoid outdoor activities';
            }

            visibilityEl.innerHTML = `<span class="${className}">${icon} ${text}</span>`;
            return text;
        }

        function formatPrecipitation(hourlyData, timezone) {
            const currentHour = getCurrentTimeInTimezone(timezone).getHours();
            const precipProb = hourlyData.precipitation_probability[currentHour] || 0;
            const precipAmount = hourlyData.precipitation[currentHour] || 0;
            
            if (precipProb === 0 && precipAmount === 0) {
                return 'None';
            }
            
            let display = '';
            if (precipProb > 0) {
                display += `${precipProb}% chance`;
            }
            
            if (precipAmount > 0) {
                const unit = precipAmount < 0.1 ? 'mm' : precipAmount < 2.54 ? 'mm' : 'in';
                const value = unit === 'in' ? (precipAmount / 25.4).toFixed(2) : precipAmount.toFixed(1);
                display += display ? `, ${value} ${unit}` : `${value} ${unit}`;
            }
            
            return display;
        }

        function updateAirQualityDisplay(aqi) {
            const airQualityEl = safeGetElement('airQuality');
            if (!airQualityEl) return;

            if (aqi === 'N/A') {
                airQualityEl.innerHTML = '<span>N/A</span>';
                return;
            }

            const aqiValue = parseInt(aqi);
            let icon, text, className;
            
            if (aqiValue <= 50) {
                icon = '';
                text = 'Good';
                className = 'air-quality-good';
            } else if (aqiValue <= 100) {
                icon = '';
                text = 'Moderate';
                className = 'air-quality-moderate';
            } else if (aqiValue <= 150) {
                icon = '';
                text = 'Unhealthy (Sensitive)';
                className = 'air-quality-poor';
            } else if (aqiValue <= 200) {
                icon = '';
                text = 'Unhealthy';
                className = 'air-quality-unhealthy';
            } else if (aqiValue <= 300) {
                icon = '';
                text = 'Very Unhealthy';
                className = 'air-quality-unhealthy';
            } else {
                icon = '';
                text = 'Hazardous';
                className = 'air-quality-unhealthy';
            }

            airQualityEl.innerHTML = `<span class="${className}">${icon} ${text}</span>`;
        }

        function updateUVIndexDisplay(data) {
            const uvIndexEl = safeGetElement('uvIndex');
            if (!uvIndexEl) return;

            // Get current time in the city's timezone
            const currentTime = getCurrentTimeInTimezone(data.timezone);
            const currentHour = currentTime.getHours();
            
            console.log('UV Debug - Current hour:', currentHour);
            console.log('UV Debug - Timezone:', data.timezone);
            console.log('UV Debug - Hourly data:', data.hourly);
            console.log('UV Debug - UV index data:', data.hourly?.uv_index);
            
            // Find the correct index in the hourly data
            let uvIndex = 0;
            
            if (data.hourly?.uv_index && data.hourly.uv_index.length > 0) {
                // Try to find the UV index for the current hour
                // First try the current hour index, then fall back to the first available
                uvIndex = data.hourly.uv_index[currentHour] || data.hourly.uv_index[0] || 0;
                
                console.log('UV Debug - UV index found:', uvIndex);
                console.log('UV Debug - Current hour UV:', data.hourly.uv_index[currentHour]);
                console.log('UV Debug - First UV:', data.hourly.uv_index[0]);
                
                // If we're at night (current hour is between 20-6), UV should be 0
                // This accounts for sunset times which vary by season
                if (currentHour >= 20 || currentHour < 6) {
                    uvIndex = 0;
                    console.log('UV Debug - Set to 0 for night time');
                }
            } else {
                console.log('UV Debug - No UV index data available');
            }
            
            // Always show the UV index, even when it's 0 (night time)
            uvIndexEl.style.display = 'flex';
            uvIndexEl.style.visibility = 'visible';
            uvIndexEl.style.opacity = '1';
            uvIndexEl.style.width = 'auto';
            uvIndexEl.style.margin = '';
            uvIndexEl.style.padding = '';
            
            let uvClass, uvText, uvIcon;
            
            if (uvIndex === 0) {
                uvClass = 'uv-low';
                uvText = 'None';
                uvIcon = '🌙';
            } else if (uvIndex <= 2) {
                uvClass = 'uv-low';
                uvText = 'Low';
                uvIcon = '☀️';
            } else if (uvIndex <= 5) {
                uvClass = 'uv-moderate';
                uvText = 'Moderate';
                uvIcon = '🌤️';
            } else if (uvIndex <= 7) {
                uvClass = 'uv-high';
                uvText = 'High';
                uvIcon = '☀️';
            } else if (uvIndex <= 10) {
                uvClass = 'uv-very-high';
                uvText = 'Very High';
                uvIcon = '🔥';
            } else {
                uvClass = 'uv-extreme';
                uvText = 'Extreme';
                uvIcon = '☠️';
            }

            uvIndexEl.className = `uv-index ${uvClass}`;
            uvIndexEl.innerHTML = `${uvIcon} UV ${uvIndex} (${uvText})`;
        }

        function updateLocalTime(timezone) {
            const localTimeEl = safeGetElement('localTime');
            if (!localTimeEl) return;

            try {
                const currentTime = getCurrentTimeInTimezone(timezone);
                let timeString = currentTime.toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true
                });
                // Remove leading zero from hour (e.g., 08:05 AM -> 8:05 AM)
                timeString = timeString.replace(/^0(\d:)/, '$1');
                localTimeEl.textContent = timeString;

                // Apply theme based on local hour
                applyTheme();
                
                // Update time every minute
                setTimeout(() => updateLocalTime(timezone), 60000);
            } catch (error) {
                console.error('Error updating local time:', error);
                localTimeEl.textContent = '--:--';
            }
        }

        // Theme override
        window.setThemeOverride = function(mode){
            try {
                localStorage.setItem('themeOverride', mode);
                applyTheme();
            } catch(_) {}
        };

        function applyTheme(){
            try {
                const override = localStorage.getItem('themeOverride') || 'auto';
                let isDay;
                if (override === 'day') isDay = true; else if (override === 'night') isDay = false; else {
                    const now = new Date();
                    const hour = now.getHours();
                    isDay = hour >= 6 && hour < 18;
                }
                document.body.classList.toggle('theme-day', isDay);
                document.body.classList.toggle('theme-night', !isDay);
            } catch(_) {}
        }

        // ===== MAIN WEATHER FETCH FUNCTION =====
        async function getWeather() {
            const cityInput = safeGetElement('cityInput');
            if (!cityInput) return;

            const searchText = cityInput.value.trim();
            if (!searchText) {
                showError('Please enter a city name');
                return;
            }

            showLoading();

            try {
                const geoData = await getLocationData(searchText);
                const { latitude, longitude, name, country, admin1 } = geoData.results[0];
                
                const unitsPref = (localStorage.getItem('units') || 'imperial');
                const tempUnit = unitsPref === 'metric' ? 'celsius' : 'fahrenheit';
                const windUnit = unitsPref === 'metric' ? 'kmh' : 'mph';
                const [weatherData, airQualityData] = await Promise.all([
                    fetchWithErrorHandling(
                        `${CONFIG.WEATHER_API}?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,wind_direction_10m,weather_code,visibility&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code,is_day,soil_moisture_0_1cm,soil_moisture_1_3cm,soil_moisture_3_9cm,precipitation_probability,precipitation,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto&temperature_unit=${tempUnit}&wind_speed_unit=${windUnit}&forecast_days=10`,
                        'Failed to fetch weather data'
                    ),
                    fetchWithErrorHandling(
                        `${CONFIG.AIR_QUALITY_API}?latitude=${latitude}&longitude=${longitude}&current=us_aqi&hourly=us_aqi`,
                        'Failed to fetch air quality data'
                    ).catch(() => ({ current: { us_aqi: 'N/A' } })) // Graceful fallback
                ]);
                
                const cityState = admin1 ? `${name}, ${admin1}` : name;
                const displayName = country ? `${cityState}, ${country}` : cityState;
                const transformedData = {
                    name,
                    displayName,
                    sys: { country },
                    main: {
                        temp: weatherData.current.temperature_2m,
                        feels_like: weatherData.current.apparent_temperature,
                        humidity: weatherData.current.relative_humidity_2m
                    },
                    weather: [{
                        description: getWeatherDescription(weatherData.current.weather_code),
                        icon: getWeatherIcon(weatherData.current.weather_code)
                    }],
                    wind: { 
                        speed: weatherData.current.wind_speed_10m,
                        direction: weatherData.current.wind_direction_10m,
                        unit: unitsPref === 'metric' ? 'km/h' : 'mph'
                    },
                    visibility: weatherData.current.visibility,
                    airQuality: airQualityData.current?.us_aqi || 'N/A',
                    airQualityHourly: airQualityData.hourly?.us_aqi || null,
                    hourly: weatherData.hourly,
                    daily: weatherData.daily,
                    timezone: weatherData.timezone
                };

                displayWeather(transformedData);
                appState.globalWeatherData = transformedData;
                
            } catch (error) {
                console.error('Weather fetch error:', error);
                showError(error.message || 'Failed to get weather data');
            }
        }

        async function getLocationData(searchText) {
            const strategies = [
                () => fetchWithErrorHandling(`${CONFIG.GEOCODING_API}?name=${encodeURIComponent(searchText)}&count=10`, 'Location search failed'),
                () => {
                    const [city, state] = searchText.split(',').map(part => part.trim());
                    return city ? fetchWithErrorHandling(`${CONFIG.GEOCODING_API}?name=${encodeURIComponent(city)}&count=10`, 'City search failed') : null;
                },
                () => {
                    const cleanSearch = searchText.replace(/[,]/g, ' ').replace(/\s+/g, ' ').trim();
                    return fetchWithErrorHandling(`${CONFIG.GEOCODING_API}?name=${encodeURIComponent(cleanSearch)}&count=10`, 'Clean search failed');
                }
            ];

            for (const strategy of strategies) {
                try {
                    const result = await strategy();
                    if (result?.results?.length) {
                        return result;
                    }
                } catch (error) {
                    console.warn('Location strategy failed:', error);
                }
            }

            throw new Error('Location not found. Please check spelling or try a different format.');
        }

        // ===== FORECAST DISPLAY FUNCTIONS =====
        function displayHourlyForecast(hourlyData, timezone) {
            const forecast = safeGetElement('hourlyForecast');
            if (!hourlyData) return;
            
            const currentTime = getCurrentTimeInTimezone(timezone);
            const currentHour = currentTime.getHours();
            const currentDate = currentTime.getDate();
            
            let startIndex = 0;
            for (let i = 0; i < hourlyData.time.length; i++) {
                const forecastTime = new Date(hourlyData.time[i]);
                if (forecastTime.getDate() === currentDate && forecastTime.getHours() <= currentHour) {
                    startIndex = i + 1;
                } else {
                    break;
                }
            }
            
            const next12Hours = hourlyData.time.slice(startIndex, startIndex + 12);
            const feelsLikeTemps = hourlyData.apparent_temperature.slice(startIndex, startIndex + 12);
            const weatherCodes = hourlyData.weather_code.slice(startIndex, startIndex + 12);
            const isDayArray = hourlyData.is_day.slice(startIndex, startIndex + 12);
            
            // Get sunrise and sunset times for the current day
            const sunrise = new Date(hourlyData.daily?.sunrise?.[0] || Date.now());
            const sunset = new Date(hourlyData.daily?.sunset?.[0] || Date.now());
            
                            // Derive AQI for the same window if available
                            let aqiSeries = null;
                            try {
                                const aqi = appState.globalWeatherData?.airQualityHourly;
                                if (aqi && aqi.length >= startIndex + 12) {
                                    aqiSeries = aqi.slice(startIndex, startIndex + 12);
                                }
                            } catch(_) {}
                            const precipSeries = (hourlyData.precipitation_probability || []).slice(startIndex, startIndex + 12);
                            renderHourlyTrend(next12Hours, feelsLikeTemps, weatherCodes, isDayArray, sunrise, sunset, aqiSeries, precipSeries);
            
            if (forecast) forecast.classList.add('show');
        }

        function classifyWeatherForTrend(code) {
            // WMO codes: 0 clear, 1-2 partly cloudy, 3 overcast, 45/48 fog,
            // 51-67 drizzle/freezing drizzle, 61-67 rain variants, 80-82 rain showers, 95-99 thunder
            if (code >= 51 && code <= 67) return 'rain';
            if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82) || (code >= 95)) return 'rain';
            if (code === 3 || code === 45 || code === 48) return 'overcast';
            // Treat 1-2 as sunny/partly sunny for the trend color
            return 'sunny';
        }

        function colorForSegment(a, b) {
            // Priority: rain (blue) > overcast (grey) > sunny (orange)
            const styles = getComputedStyle(document.body);
            const rain = styles.getPropertyValue('--chart-rain')?.trim() || '#3498db';
            const overcast = styles.getPropertyValue('--chart-overcast')?.trim() || '#95a5a6';
            const sunny = styles.getPropertyValue('--chart-sunny')?.trim() || '#f39c12';
            if (a === 'rain' || b === 'rain') return rain;
            if (a === 'overcast' || b === 'overcast') return overcast;
            return sunny;
        }

        let hourlyTrendMode = 'temperature';
        window.setHourlyTrendMode = function(mode){
            hourlyTrendMode = mode;
            // Rebuild using last known data if available
            if (appState._lastHourlyPayload) {
                const p = appState._lastHourlyPayload;
                renderHourlyTrend(p.times, p.temps, p.codes, p.isDayArr, p.sunrise, p.sunset, p.aqiSeries, p.precipSeries);
            }
        };

        function renderHourlyTrend(times, temps, codes, isDayArr, sunrise, sunset, aqiSeries, precipSeries) {
            const container = document.getElementById('hourlyContainer');
            if (!container) return;

            // Cache payload for mode switching
            appState._lastHourlyPayload = { times, temps, codes, isDayArr, sunrise, sunset, aqiSeries, precipSeries };

            container.innerHTML = '';

            // Ensure container has no extra padding affecting inner SVG width
            try { container.style.padding = '0'; container.style.boxSizing = 'border-box'; } catch(_) {}
            const width = Math.max(1, (container.getBoundingClientRect && container.getBoundingClientRect().width) || container.clientWidth || 800);
            const height = 230;
            const paddingLeft = 10;
            const paddingRight = 20;
            const paddingTop = 28;
            const paddingBottom = 46;
            const chartWidth = width - paddingLeft - paddingRight;
            const chartHeight = height - paddingTop - paddingBottom;
            const clearanceBottom = 14; // keep the trend line above the x-axis

            const minTemp = Math.min(...temps.map(t => Math.round(t)));
            const maxTemp = Math.max(...temps.map(t => Math.round(t)));
            const range = Math.max(1, maxTemp - minTemp);

            const usableHeight = Math.max(1, chartHeight - clearanceBottom);
            const points = temps.map((t, i) => {
                const x = paddingLeft + (chartWidth * (i / (temps.length - 1)));
                let y = paddingTop + (usableHeight * (1 - ((t - minTemp) / range)));
                if (y < paddingTop + 2) y = paddingTop + 2; // prevent clipping at the top
                // Guard: ensure we never draw below baseline - clearance
                const baselineY = paddingTop + chartHeight - clearanceBottom;
                if (y > baselineY) y = baselineY;
                return { x, y, t };
            });

            // Build SVG
            const svgParts = [];
            // Use responsive width so SVG always matches container; preserveAspectRatio none to fill width
            svgParts.push(`<svg width="100%" height="${height}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">`);

            // Axis (bottom only)
            svgParts.push(`<line x1="${paddingLeft}" y1="${height - paddingBottom}" x2="${width - paddingRight}" y2="${height - paddingBottom}" stroke="#e0e0e0"/>`);

            const baselineY = paddingTop + chartHeight - clearanceBottom;
            if (hourlyTrendMode === 'temperature' || hourlyTrendMode === 'all') {
                // Area fill under temp line (subtle)
                const areaPath = [
                    `M ${points[0].x.toFixed(1)} ${baselineY.toFixed(1)}`,
                    ...points.map(p => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`),
                    `L ${points[points.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)}`,
                    'Z'
                ].join(' ');
                const styles = getComputedStyle(document.body);
                const area = styles.getPropertyValue('--chart-area')?.trim() || 'rgba(102,126,234,0.10)';
                svgParts.push(`<path d="${areaPath}" fill="${area}" stroke="none"/>`);
            }

            if (hourlyTrendMode === 'temperature' || hourlyTrendMode === 'all') {
                // Multi-colored temp trend line: draw segment per pair with color by weather; night segments black
                const conditions = (codes || []).map(c => classifyWeatherForTrend(c));
                const dayMask = (isDayArr || []).map(v => !!v);
                for (let i = 0; i < points.length - 1; i++) {
                    const p1 = points[i];
                    const p2 = points[i + 1];
                    let segColor = colorForSegment(conditions[i] || 'sunny', conditions[i + 1] || 'sunny');
                    if (dayMask.length === points.length && (!dayMask[i] || !dayMask[i + 1])) {
                        segColor = '#000000';
                    }
                    svgParts.push(`<line x1="${p1.x.toFixed(1)}" y1="${p1.y.toFixed(1)}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}" stroke="${segColor}" stroke-width="3" stroke-linecap="round"/>`);
                }
            }

            // AQI secondary trend (multi-state color by AQI class), scaled to the same chart using AQI min/max
            if ((hourlyTrendMode === 'aqi' || hourlyTrendMode === 'all') && Array.isArray(aqiSeries) && aqiSeries.length === times.length) {
                const aqiNums = aqiSeries.map(v => parseInt(v, 10)).map(v => (isNaN(v) ? 0 : v));
                const aqiMin = Math.min(...aqiNums);
                const aqiMax = Math.max(...aqiNums);
                const aqiRange = Math.max(1, aqiMax - aqiMin);
                const aqiPoints = aqiNums.map((v, i) => {
                    const x = paddingLeft + (chartWidth * (i / (aqiNums.length - 1)));
                    let y = paddingTop + (usableHeight * (1 - ((v - aqiMin) / aqiRange)));
                    if (y > baselineY) y = baselineY - 2;
                    return { x, y, v };
                });
                const aqiColorFor = (value) => {
                    if (value <= 50) return '#27ae60';      // Good
                    if (value <= 100) return '#f39c12';     // Moderate
                    if (value <= 150) return '#e67e22';     // Unhealthy (Sensitive)
                    if (value <= 200) return '#e74c3c';     // Unhealthy
                    if (value <= 300) return '#c0392b';     // Very Unhealthy
                    return '#8e44ad';                       // Hazardous
                };
                for (let i = 0; i < aqiPoints.length - 1; i++) {
                    const p1 = aqiPoints[i];
                    const p2 = aqiPoints[i + 1];
                    const color = aqiColorFor(aqiNums[i + 1]);
                    svgParts.push(`<line x1="${p1.x.toFixed(1)}" y1="${p1.y.toFixed(1)}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}" stroke="${color}" stroke-width="2" stroke-dasharray="3,3" stroke-linecap="round"/>`);
                }
            }

            // Rain probability trend (bars or thin area)
            if ((hourlyTrendMode === 'rain' || hourlyTrendMode === 'all') && Array.isArray(precipSeries) && precipSeries.length === times.length) {
                const bars = precipSeries.map(v => (isNaN(parseInt(v,10)) ? 0 : parseInt(v,10)));
                for (let i = 0; i < bars.length; i++) {
                    const x = paddingLeft + (chartWidth * (i / (bars.length - 1)));
                    const barWidth = Math.max(2, chartWidth / (bars.length * 2));
                    const barHeight = (bars[i] / 100) * usableHeight;
                    const y = baselineY - barHeight;
                    const styles = getComputedStyle(document.body);
                    const rainFill = styles.getPropertyValue('--chart-rain-fill')?.trim() || 'rgba(52,152,219,0.25)';
                    svgParts.push(`<rect x="${(x - barWidth/2).toFixed(1)}" y="${y.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${barHeight.toFixed(1)}" fill="${rainFill}" stroke="none"/>`);
                    // percentage label above bar
                    if (bars[i] > 0) {
                        const labelY = Math.max(paddingTop + 12, y - 4);
                        svgParts.push(`<text x="${x.toFixed(1)}" y="${labelY.toFixed(1)}" font-size="10" fill="#3498db" text-anchor="middle">${bars[i]}%</text>`);
                    }
                }
            }

            // Sunrise/Sunset markers if within displayed range
            try {
                const startT = new Date(times[0]).getTime();
                const endT = new Date(times[times.length - 1]).getTime();
                const span = endT - startT || 1;
                function addMarker(dt, label) {
                    if (!dt) return;
                    const ms = dt.getTime();
                    if (ms < startT || ms > endT) return;
                    const ratio = (ms - startT) / span;
                    const x = paddingLeft + chartWidth * ratio;
                    const yTop = paddingTop;
                    const yBot = height - paddingBottom;
                    svgParts.push(`<line x1="${x.toFixed(1)}" y1="${yTop}" x2="${x.toFixed(1)}" y2="${yBot}" stroke="#f1c40f" stroke-dasharray="4,4" stroke-width="1"/>`);
                    svgParts.push(`<text x="${x.toFixed(1)}" y="${(yTop + 12)}" font-size="11" fill="#f1c40f" text-anchor="middle">${label}</text>`);
                }
                addMarker(sunrise instanceof Date ? sunrise : new Date(sunrise), 'Sunrise');
                addMarker(sunset instanceof Date ? sunset : new Date(sunset), 'Sunset');
            } catch (_) {}

            // Value labels (no dots). Hide temp labels if in rain-only mode
            if (hourlyTrendMode !== 'rain') {
                points.forEach((p) => {
                    const textY = Math.max(paddingTop + 12, p.y - 8);
                    const isMetric = (localStorage.getItem('units') || 'imperial') === 'metric';
                    const label = `${Math.round(p.t)}°${isMetric ? 'C' : 'F'}`;
                    svgParts.push(`<text x="${p.x.toFixed(1)}" y="${textY.toFixed(1)}" font-size="11" fill="#333" text-anchor="middle">${label}</text>`);
                });
            }

            // X-axis time labels (every 2 points)
            times.forEach((iso, i) => {
                if (i % 2 !== 0) return;
                const d = new Date(iso);
                const h = d.getHours();
                const label = h === 0 ? '12 AM' : h === 12 ? '12 PM' : h > 12 ? `${h - 12} PM` : `${h} AM`;
                const x = paddingLeft + (chartWidth * (i / (times.length - 1)));
                svgParts.push(`<text x="${x.toFixed(1)}" y="${height - paddingBottom + 18}" font-size="11" fill="#666" text-anchor="middle">${label}</text>`);
            });

            svgParts.push('</svg>');
            const wrapper = document.createElement('div');
            wrapper.style.width = '100%';
            wrapper.style.overflowX = 'hidden';
            wrapper.innerHTML = svgParts.join('');
            container.appendChild(wrapper);

            const hourlyForecast = document.getElementById('hourlyForecast');
            if (hourlyForecast) hourlyForecast.classList.add('show');
        }

        // Map numeric AQI to a label/icon/color for display
        function classifyAQI(aqiValue) {
            var aqiNum = typeof aqiValue === 'number' ? aqiValue : parseInt(aqiValue, 10);
            if (isNaN(aqiNum)) return { label: 'N/A', icon: '🌫️', color: '#666' };
            if (aqiNum <= 50) return { label: 'Good', icon: '😊', color: '#27ae60' };
            if (aqiNum <= 100) return { label: 'Moderate', icon: '😐', color: '#f39c12' };
            if (aqiNum <= 150) return { label: 'Unhealthy (Sensitive)', icon: '😷', color: '#e67e22' };
            if (aqiNum <= 200) return { label: 'Unhealthy', icon: '😷', color: '#e74c3c' };
            if (aqiNum <= 300) return { label: 'Very Unhealthy', icon: '😷', color: '#c0392b' };
            return { label: 'Hazardous', icon: '☠️', color: '#8e44ad' };
        }

        function createHourlyCards(times, feelsLikeTemps, weatherCodes, isDayArray, sunrise, sunset) {
            const container = document.getElementById('hourlyContainer');
            if (!container) return;

            // Clear existing content
            container.innerHTML = '';

            // Limit to 12 hours
            const maxHours = 12;
            const limitedTimes = times.slice(0, maxHours);
            const limitedTemps = feelsLikeTemps.slice(0, maxHours);
            const limitedCodes = weatherCodes.slice(0, maxHours);
            const limitedIsDay = isDayArray.slice(0, maxHours);

            // Create hourly cards
            limitedTimes.forEach((time, index) => {
                const temp = limitedTemps[index];
                const weatherCode = limitedCodes[index];
                const isDay = limitedIsDay[index];
                
                const timeObj = new Date(time);
                const hour = timeObj.getHours();
                const timeString = hour === 0 ? '12 AM' : 
                                 hour === 12 ? '12 PM' : 
                                 hour > 12 ? `${hour - 12} PM` : `${hour} AM`;

                // Get weather icon and description
                const weatherInfo = getWeatherInfo(weatherCode, isDay);
                
                // Get air quality for this hour (currently using current AQI)
                const aqiRaw = appState.globalWeatherData?.airQuality ?? 'N/A';
                const aqiNum = typeof aqiRaw === 'number' ? aqiRaw : parseInt(aqiRaw, 10);
                const aqiInfo = classifyAQI(aqiRaw);
                const aqiText = isNaN(aqiNum) ? aqiInfo.label : `${aqiInfo.label} (${aqiNum})`;
                
                const card = document.createElement('div');
                card.className = 'hourly-item';
                card.innerHTML = `
                    <div class="hourly-time">${timeString}</div>
                    <div class="hourly-icon">${weatherInfo.icon}</div>
                    <div class="hourly-temp">${Math.round(temp)}°</div>
                    <div class="hourly-desc">${weatherInfo.description}</div>
                `;
                
                container.appendChild(card);
            });

            // Show the hourly forecast
            const hourlyForecast = document.getElementById('hourlyForecast');
            if (hourlyForecast) {
                hourlyForecast.classList.add('show');
            }
        }

        function displayDailyForecast(dailyData) {
            const container = safeGetElement('dailyContainer');
            const forecast = safeGetElement('dailyForecast');
            
            if (!container || !dailyData?.time || !dailyData.temperature_2m_max) {
                console.error('Invalid daily forecast data');
                return;
            }
            
            container.innerHTML = '';
            
            dailyData.time.forEach((time, index) => {
                const dailyItem = createDailyItem(
                    time,
                    dailyData.temperature_2m_max[index],
                    dailyData.temperature_2m_min[index],
                    dailyData.weather_code[index]
                );
                container.appendChild(dailyItem);
            });
            
            if (forecast) forecast.classList.add('show');
        }

        function createDailyItem(time, maxTemp, minTemp, weatherCode) {
            const date = new Date(time);
            const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
            const monthDay = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            
            const description = getWeatherDescription(weatherCode);
            const icon = getWeatherIcon(weatherCode);
            
            const dailyItem = document.createElement('div');
            dailyItem.className = 'daily-item';
            dailyItem.innerHTML = `
                <div class="daily-date">${dayName}<br>${monthDay}</div>
                <div class="daily-icon">${icon}</div>
                <div class="daily-temp">
                    <span class="daily-temp-high">${Math.round(maxTemp)}°</span>
                    <span class="daily-temp-low">${Math.round(minTemp)}°</span>
                </div>
                <div class="daily-desc">${description}</div>
            `;
            
            return dailyItem;
        }

        // ===== SETTINGS AND ASSESSMENT FUNCTIONS =====
        function initializeSettings() {
            try {
                setupRangeSliders();
                setupEventListeners();
                setupActivitySelector();
                updateAssessment();
            } catch (error) {
                console.error('Failed to initialize settings:', error);
            }
        }

        function setupActivitySelector() {
            const activityCards = document.querySelectorAll('.activity-card');
            console.log('Found activity cards:', activityCards.length);
            
            activityCards.forEach((card, index) => {
                console.log(`Setting up activity card ${index}:`, card.getAttribute('data-activity'));
                card.addEventListener('click', function() {
                    const selectedActivity = this.getAttribute('data-activity');
                    console.log('Activity selected:', selectedActivity);
                    
                    // Remove active state from all cards
                    activityCards.forEach(c => {
                        c.setAttribute('aria-checked', 'false');
                    });
                    
                    // Set active state for clicked card
                    this.setAttribute('aria-checked', 'true');
                    
                    // Update weather conditions title
                    updateWeatherConditionsTitle(selectedActivity);
                    
                    // Update activity-specific settings
                    updateActivitySpecificSettings(selectedActivity);
                    updateAssessment();
                    });
                });

            // Set default activity (cycling)
            const defaultCard = document.querySelector('[data-activity="cycling"]');
            console.log('Default cycling card found:', !!defaultCard);
            if (defaultCard) {
                defaultCard.setAttribute('aria-checked', 'true');
                updateWeatherConditionsTitle('cycling');
                updateActivitySpecificSettings('cycling');
            }
        }

        function updateWeatherConditionsTitle(activity) {
            const title = document.getElementById('weatherConditionsTitle');
            if (!title) return;
            
            const activityNames = {
                'cycling': 'Cycling',
                'running': 'Running', 
                'golfing': 'Golfing',
                'hiking': 'Hiking',
                'swimming': 'Swimming',
                'climbing': 'Climbing',
                'scubadive': 'Scuba Dive',
                'mountainbike': 'Mountain Biking'
            };
            
            const activityName = activityNames[activity] || 'Sports';
            title.textContent = `🌤️ Sports Weather Presets: ${activityName}`;
        }

        function updateActivitySpecificSettings(activity) {
            const precipitationGroup = document.getElementById('precipitationGroup');
            const durationGroup = document.getElementById('durationGroup');
            const activitySpecific = document.getElementById('activitySpecific');
            const specificTitle = document.getElementById('specificTitle');
            const specificContent = document.getElementById('specificContent');
            
            // Reset all groups to visible
            if (precipitationGroup) precipitationGroup.style.display = 'block';
            if (durationGroup) durationGroup.style.display = 'block';
            if (activitySpecific) activitySpecific.style.display = 'none';
            
            // Update duration label based on activity
            const durationLabel = document.getElementById('durationLabelText');
            if (durationLabel) {
                const activityNames = {
                    'cycling': 'Cycling Duration',
                    'running': 'Running Duration',
                    'golfing': 'Golf Duration',
                    'hiking': 'Hike Duration',
                    'swimming': 'Swimming Duration',
                    'climbing': 'Climbing Duration',
                    'scubadive': 'Dive Duration',
                    'mountainbike': 'Mountain Bike Duration'
                };
                const activityName = activityNames[activity] || 'Sport Duration';
                durationLabel.innerHTML = `${activityName}: <span id="durationLabel">2 hours</span>`;
            }
            
            // Reset duration labels to hours for non-running activities
            const durationLabels = document.querySelectorAll('#durationGroup .range-labels span');
            if (durationLabels.length >= 3 && activity !== 'running') {
                durationLabels[0].textContent = '1 hour';
                durationLabels[1].textContent = '4 hours';
                durationLabels[2].textContent = '8 hours';
            }
            
            switch (activity) {
                case 'cycling':
                    if (activitySpecific) {
                        activitySpecific.style.display = 'block';
                        specificTitle.textContent = '🚴 Cycling Settings';
                        specificContent.innerHTML = `
                            <div class="condition-group">
                                <label id="stopsLabel">Number of Stops: <span id="stopsValue">0</span></label>
                                <div class="range-container">
                                    <div class="range-track">
                                        <div class="range-fill" id="stopsFill"></div>
                                        <input type="range" id="stopsSlider" min="0" max="5" value="0" class="range-slider">
                                    </div>
                                    <div class="range-labels">
                                        <span>0 stops</span>
                                        <span>2 stops</span>
                                        <span>5 stops</span>
                                    </div>
                                </div>
                            </div>
                        `;
                        setupStopsSlider();
                    }
                    break;
                    
                case 'mountainbike':
                    // Remove trail difficulty tuning; rely on global sliders only
                    if (activitySpecific) {
                        activitySpecific.style.display = 'none';
                        if (specificTitle) specificTitle.textContent = '';
                        if (specificContent) specificContent.innerHTML = '';
                    }
                    break;
                    
                case 'running':
                    // Update duration labels for running (show minutes)
                    const durationLabels = document.querySelectorAll('#durationGroup .range-labels span');
                    if (durationLabels.length >= 3) {
                        durationLabels[0].textContent = '60 minutes';
                        durationLabels[1].textContent = '240 minutes';
                        durationLabels[2].textContent = '480 minutes';
                    }
                    break;
                    
                case 'golfing':
                    if (precipitationGroup) precipitationGroup.style.display = 'none';
                    if (durationGroup) durationGroup.style.display = 'none';
                    if (activitySpecific) {
                        activitySpecific.style.display = 'block';
                        specificTitle.textContent = '⛳ Golf Settings';
                        specificContent.innerHTML = `
                            <div class="condition-group">
                                <label>Number of Holes</label>
                                <div class="option-grid">
                                    <div class="option-card" data-value="9" role="radio" aria-checked="false">
                                        <div class="option-number">9</div>
                                        <div class="option-label">Holes</div>
                                    </div>
                                    <div class="option-card" data-value="18" role="radio" aria-checked="true">
                                        <div class="option-number">18</div>
                                        <div class="option-label">Holes</div>
                                    </div>
                                </div>
                            </div>
                        `;
                        setupOptionCards();
                    }
                    break;
                    
                case 'hiking':
                    if (durationGroup) durationGroup.style.display = 'none';
                    if (activitySpecific) {
                        activitySpecific.style.display = 'block';
                        specificTitle.textContent = '🥾 Hike Settings';
                        specificContent.innerHTML = `
                            <div class="condition-group">
                                <label>Hike Distance (miles)</label>
                                <div class="range-container">
                                    <div class="range-track">
                                        <div class="range-fill" id="hikeFill"></div>
                                        <input type="range" id="hikeSlider" min="1" max="15" value="5" class="range-slider">
                                    </div>
                                    <div class="range-display">
                                        <span id="hikeValue">5 miles</span>
                                    </div>
                                    <div class="range-labels">
                                        <span>1 mile</span>
                                        <span>5 miles</span>
                                        <span>15 miles</span>
                                    </div>
                                </div>
                            </div>
                        `;
                        setupHikeSlider();
                    }
                    break;

                case 'scubadive':
                    // We hide default duration group and show a simple info for dive planning
                    if (durationGroup) durationGroup.style.display = 'none';
                    if (activitySpecific) {
                        activitySpecific.style.display = 'block';
                        specificTitle.textContent = '🤿 Scuba Settings';
                        specificContent.innerHTML = `
                            <div class="condition-group">
                                <label>Planning Tips</label>
                                <div class="range-container" style="text-align:left;">
                                    <div style="font-size: 0.9rem; color:#333;">
                                        Check local dive shop/site conditions (tide, visibility, surge). Bring appropriate exposure protection.
                                    </div>
                                </div>
                            </div>
                        `;
                    }
                    break;
                    
                default:
                    // For cycling, running, swimming, climbing - show default settings
                    break;
            }

            // Respect global slider visibility setting
            try {
                if (appState && appState.slidersHidden) {
                    const specificPanelForce = document.getElementById('activitySpecific');
                    if (specificPanelForce) specificPanelForce.style.display = 'none';
                }
            } catch (_) {}
        }

        function setupOptionCards() {
            const optionCards = document.querySelectorAll('.option-card');
            optionCards.forEach(card => {
                card.addEventListener('click', function() {
                    const value = this.getAttribute('data-value');
                    
                    // Remove active state from all cards
                    optionCards.forEach(c => {
                        c.setAttribute('aria-checked', 'false');
                    });
                    
                    // Set active state for clicked card
                    this.setAttribute('aria-checked', 'true');
                    
                    updateAssessment();
                });
            });
        }

        function setupRangeSliders() {
            // Temperature range sliders
            const tempMin = document.getElementById('tempMin');
            const tempMax = document.getElementById('tempMax');
            const tempFill = document.getElementById('tempFill');
            // Convert slider ranges/values per unit
            try {
                const isMetric = (localStorage.getItem('units') || 'imperial') === 'metric';
                if (tempMin && tempMax) {
                    if (isMetric) {
                        // Approximate F->C conversion for defaults
                        const fToC = f => Math.round((f - 32) * 5/9);
                        tempMin.min = fToC(0);   // ~-18C, keep reasonable
                        tempMin.max = fToC(120); // ~49C
                        tempMax.min = fToC(0);
                        tempMax.max = fToC(120);
                        if (!tempMin.dataset.initC) {
                            tempMin.value = fToC(parseInt(tempMin.value || 65));
                            tempMax.value = fToC(parseInt(tempMax.value || 85));
                            tempMin.dataset.initC = '1';
                        }
                    } else {
                        // Imperial ranges
                        tempMin.min = 0; tempMin.max = 120;
                        tempMax.min = 0; tempMax.max = 120;
                        if (!tempMin.dataset.initF) {
                            const cToF = c => Math.round((c * 9/5) + 32);
                            // If current values are in C (reasonable bound), convert back
                            if (parseInt(tempMax.value) <= 60) {
                                tempMin.value = cToF(parseInt(tempMin.value || 18));
                                tempMax.value = cToF(parseInt(tempMax.value || 29));
                            }
                            tempMin.dataset.initF = '1';
                        }
                    }
                }
            } catch(_) {}
            
            console.log('Temperature elements:', { tempMin, tempMax, tempFill });
            
            if (tempMin && tempMax && tempFill) {
                [tempMin, tempMax].forEach(slider => {
                    slider.addEventListener('input', (e) => {
                        console.log('Slider input:', e.target.id, e.target.value);
                        updateTemperatureRange();
                    });
                    slider.addEventListener('mousedown', (e) => {
                        console.log('Slider mousedown:', e.target.id);
                    });
                });
                updateTemperatureRange();
            }
            
            // Wind slider
            const windSlider = document.getElementById('windSlider');
            const windFill = document.getElementById('windFill');
            try {
                const isMetric = (localStorage.getItem('units') || 'imperial') === 'metric';
                if (windSlider) {
                    if (isMetric) {
                        // mph -> km/h (15 mph ≈ 24 km/h)
                        windSlider.min = 0; windSlider.max = 40;
                        if (!windSlider.dataset.initKmh) {
                            windSlider.value = Math.round(parseInt(windSlider.value || 15) * 1.609);
                            windSlider.dataset.initKmh = '1';
                        }
                    } else {
                        windSlider.min = 0; windSlider.max = 25;
                        if (!windSlider.dataset.initMph) {
                            // If value likely in km/h, convert back
                            if (parseInt(windSlider.value) > 30) {
                                windSlider.value = Math.round(parseInt(windSlider.value) / 1.609);
                            }
                            windSlider.dataset.initMph = '1';
                        }
                    }
                }
            } catch(_) {}
            
            console.log('Wind elements:', { windSlider, windFill });
            
            if (windSlider && windFill) {
                windSlider.addEventListener('input', updateWind);
                updateWind();
            }
            
            // Precipitation slider
            const precipSlider = document.getElementById('precipSlider');
            const precipFill = document.getElementById('precipFill');
            
            if (precipSlider && precipFill) {
                precipSlider.addEventListener('input', updatePrecipitation);
                updatePrecipitation();
            }
            
            // Duration slider
            const durationSlider = document.getElementById('durationSlider');
            const durationFill = document.getElementById('durationFill');
            
            if (durationSlider && durationFill) {
                durationSlider.addEventListener('input', updateDuration);
                updateDuration();
            }
            
            // Initialize assessment with default cycling settings
            updateAssessment();

            // Toggle show/hide for sliders panel
            try {
                const toggleBtn = document.getElementById('toggleSlidersBtn');
                const slidersPanel = document.querySelector('.weather-conditions');
                const specificPanel = document.getElementById('activitySpecific');
                const getCurrentActivity = () => {
                    const selectedActivity = document.querySelector('.activity-card[aria-checked="true"]');
                    return selectedActivity ? selectedActivity.getAttribute('data-activity') : 'cycling';
                };
                if (toggleBtn && slidersPanel) {
                    const applyState = () => {
                        if (appState.slidersHidden) {
                            slidersPanel.style.display = 'none';
                            if (specificPanel) specificPanel.style.display = 'none';
                            toggleBtn.textContent = 'Show Sliders';
                        } else {
                            slidersPanel.style.display = 'block';
                            // Re-render activity-specific section according to current activity
                            updateActivitySpecificSettings(getCurrentActivity());
                            toggleBtn.textContent = 'Hide Sliders';
                        }
                    };
                    applyState();
                    toggleBtn.addEventListener('click', function(){
                        appState.slidersHidden = !appState.slidersHidden;
                        applyState();
                    });
                }
            } catch (_) {}
        }

        function updateSliderThumbValue(slider, value) {
            // Remove existing thumb value display
            const existingThumb = slider.parentNode.querySelector('.slider-thumb-value');
            if (existingThumb) {
                existingThumb.remove();
            }
            
            // Create new thumb value display
            const thumbValue = document.createElement('div');
            thumbValue.className = 'slider-thumb-value';
            thumbValue.textContent = value;
            thumbValue.style.position = 'absolute';
            thumbValue.style.top = '-35px';
            thumbValue.style.background = '#667eea';
            thumbValue.style.color = 'white';
            thumbValue.style.padding = '4px 8px';
            thumbValue.style.borderRadius = '6px';
            thumbValue.style.fontSize = '12px';
            thumbValue.style.fontWeight = '600';
            thumbValue.style.whiteSpace = 'nowrap';
            thumbValue.style.opacity = '0';
            thumbValue.style.transition = 'opacity 0.2s ease';
            thumbValue.style.pointerEvents = 'none';
            thumbValue.style.zIndex = '10';
            
            // Calculate position based on slider value (percent of track) and center with translateX
            const range = slider.max - slider.min;
            const percent = ((slider.value - slider.min) / range) * 100;
            thumbValue.style.left = `${percent}%`;
            thumbValue.style.transform = 'translateX(-50%)';
            
            slider.parentNode.appendChild(thumbValue);
            
            // Show value on hover/focus
            slider.addEventListener('mouseenter', () => {
                thumbValue.style.opacity = '1';
            });
            
            slider.addEventListener('mouseleave', () => {
                thumbValue.style.opacity = '0';
            });
            
            slider.addEventListener('input', () => {
                // Update position based on new value
                const range = slider.max - slider.min;
                const percent = ((slider.value - slider.min) / range) * 100;
                thumbValue.style.left = `${percent}%`;
                
                thumbValue.style.opacity = '1';
                setTimeout(() => {
                    thumbValue.style.opacity = '0';
                }, 1000);
            });
        }

        function updateTemperatureRange() {
            const tempMin = document.getElementById('tempMin');
            const tempMax = document.getElementById('tempMax');
            const tempFill = document.getElementById('tempFill');
            
            console.log('Temperature elements:', { tempMin, tempMax, tempFill });
            
            if (!tempMin || !tempMax || !tempFill) return;
            
            const min = parseInt(tempMin.value);
            const max = parseInt(tempMax.value);
            
            if (min > max) {
                tempMax.value = min;
            }
            
            // Update the label as well
            const tempLabel = document.getElementById('tempLabel');
            if (tempLabel) {
                const isMetric = (localStorage.getItem('units') || 'imperial') === 'metric';
                const unit = isMetric ? '°C' : '°F';
                tempLabel.textContent = `${tempMin.value}${unit} - ${tempMax.value}${unit}`;
            }
            
            const range = tempMax.max - tempMin.min;
            const minPercent = ((min - tempMin.min) / range) * 100;
            const maxPercent = ((max - tempMin.min) / range) * 100;
            
            // Ensure percentages are within bounds
            const clampedMinPercent = Math.max(0, Math.min(100, minPercent));
            const clampedMaxPercent = Math.max(0, Math.min(100, maxPercent));
            
            console.log('Temperature calculation:', { 
                min, max, range, 
                tempMinMin: tempMin.min, tempMaxMax: tempMax.max,
                minPercent: clampedMinPercent, maxPercent: clampedMaxPercent, 
                width: clampedMaxPercent - clampedMinPercent 
            });
            
            tempFill.style.left = `${clampedMinPercent}%`;
            tempFill.style.width = `${clampedMaxPercent - clampedMinPercent}%`;
            
            // Update thumb values
            const isMetric = (localStorage.getItem('units') || 'imperial') === 'metric';
            const unit = isMetric ? '°C' : '°F';
            updateSliderThumbValue(tempMin, `${min}${unit}`);
            updateSliderThumbValue(tempMax, `${max}${unit}`);
            
            console.log('Temperature fill:', { min, max, minPercent, maxPercent, left: `${clampedMinPercent}%`, width: `${clampedMaxPercent - clampedMinPercent}%` });
            
            updateAssessment();
        }

        function updateWind() {
            const windSlider = document.getElementById('windSlider');
            const windFill = document.getElementById('windFill');
            
            console.log('Wind elements:', { windSlider, windFill });
            
            if (!windSlider || !windFill) return;
            
            const value = parseInt(windSlider.value);
            
            // Update the label as well
            const windLabel = document.getElementById('windLabel');
            if (windLabel) {
                const isMetric = (localStorage.getItem('units') || 'imperial') === 'metric';
                windLabel.textContent = `${value} ${isMetric ? 'km/h' : 'mph'}`;
            }
            
            const range = windSlider.max - windSlider.min;
            const percent = ((value - windSlider.min) / range) * 100;
            
            // For single sliders, the fill should start from left (0%) and extend to the slider position
            windFill.style.left = '0%';
            windFill.style.width = `${percent}%`;
            
            // Update thumb value
            const isMetric = (localStorage.getItem('units') || 'imperial') === 'metric';
            updateSliderThumbValue(windSlider, `${value} ${isMetric ? 'km/h' : 'mph'}`);
            
            console.log('Wind fill:', { value, percent, left: '0%', width: `${percent}%` });
            
            updateAssessment();
        }

        function updatePrecipitation() {
            const precipSlider = document.getElementById('precipSlider');
            const precipFill = document.getElementById('precipFill');
            
            if (!precipSlider || !precipFill) return;
            
            const value = parseInt(precipSlider.value);
            
            // Update the label as well
            const precipLabel = document.getElementById('precipLabel');
            if (precipLabel) {
                precipLabel.textContent = `${value}%`;
            }
            
            const range = precipSlider.max - precipSlider.min;
            const percent = ((value - precipSlider.min) / range) * 100;
            
            // For single sliders, the fill should start from left (0%) and extend to the slider position
            precipFill.style.left = '0%';
            precipFill.style.width = `${percent}%`;
            
            // Update thumb value
            updateSliderThumbValue(precipSlider, `${value}%`);
            
            updateAssessment();
        }

        function updateHike() {
            const hikeSlider = document.getElementById('hikeSlider');
            const hikeFill = document.getElementById('hikeFill');
            
            if (!hikeSlider || !hikeFill) return;
            
            const value = parseInt(hikeSlider.value);
            
            const range = hikeSlider.max - hikeSlider.min;
            const percent = ((value - hikeSlider.min) / range) * 100;
            
            // For single sliders, the fill should start from left (0%) and extend to the slider position
            hikeFill.style.left = '0%';
            hikeFill.style.width = `${percent}%`;
            
            updateAssessment();
        }

        function setupStopsSlider() {
            const stopsSlider = document.getElementById('stopsSlider');
            if (stopsSlider) {
                stopsSlider.addEventListener('input', updateStops);
                updateStops();
            }
        }

        function updateStops() {
            const stopsSlider = document.getElementById('stopsSlider');
            const stopsFill = document.getElementById('stopsFill');
            const stopsValue = document.getElementById('stopsValue');
            const stopsLabel = document.getElementById('stopsLabel');
            
            if (!stopsSlider || !stopsFill) return;
            
            const value = parseInt(stopsSlider.value);
            
            // Update the display value
            if (stopsValue) {
                stopsValue.textContent = `${value}`;
            }
            if (stopsLabel) {
                stopsLabel.innerHTML = `Number of Stops: <span id="stopsValue">${value}</span>`;
            }
            
            const range = stopsSlider.max - stopsSlider.min;
            const percent = ((value - stopsSlider.min) / range) * 100;
            
            // For single sliders, the fill should start from left (0%) and extend to the slider position
            stopsFill.style.left = '0%';
            stopsFill.style.width = `${percent}%`;
            
            updateAssessment();
        }

        function setupHikeSlider() {
            const hikeSlider = document.getElementById('hikeSlider');
            if (hikeSlider) {
                hikeSlider.addEventListener('input', updateHike);
                updateHike();
            }
        }

        function updateDuration() {
            const durationSlider = document.getElementById('durationSlider');
            const durationFill = document.getElementById('durationFill');
            
            console.log('Duration elements:', { durationSlider, durationFill });
            
            if (!durationSlider || !durationFill) return;
            
            const value = parseInt(durationSlider.value);
            
            // Get the selected activity to determine the unit
            const selectedActivity = document.querySelector('.activity-card[aria-checked="true"]');
            const activity = selectedActivity ? selectedActivity.getAttribute('data-activity') : 'cycling';
            
            if (activity === 'running') {
                // For running, show minutes (1-8 hours = 60-480 minutes)
                const minutes = value * 60;
                
                // Update the label as well
                const durationLabel = document.getElementById('durationLabel');
                if (durationLabel) {
                    durationLabel.textContent = `${minutes} minutes`;
                }
            } else {
                // For other activities, show hours
                
                // Update the label as well
                const durationLabel = document.getElementById('durationLabel');
                if (durationLabel) {
                    durationLabel.textContent = `${value} hour${value > 1 ? 's' : ''}`;
                }
            }
            
            const range = durationSlider.max - durationSlider.min;
            const percent = ((value - durationSlider.min) / range) * 100;
            
            // For single sliders, the fill should start from left (0%) and extend to the slider position
            durationFill.style.left = '0%';
            durationFill.style.width = `${percent}%`;
            
            // Update thumb value
            const displayValue = activity === 'running' ? `${value * 60} min` : `${value} hr`;
            updateSliderThumbValue(durationSlider, displayValue);
            
            updateAssessment();
        }

        function handleSliderChange(config) {
            const minEl = safeGetElement(config.min);
            const maxEl = safeGetElement(config.max);
            const rangeEl = safeGetElement(config.range);
            const connectorEl = safeGetElement(config.connector);

            if (!minEl || !maxEl || !rangeEl || !connectorEl) return;

            const min = parseInt(minEl.value);
            const max = parseInt(maxEl.value);

            if (min > max) {
                if (config.min === 'tempMin' || config.min === 'windMin') {
                    maxEl.value = min;
                } else {
                    minEl.value = max;
                }
            }

            rangeEl.textContent = `${minEl.value} - ${maxEl.value}`;
            updateConnector(connectorEl, minEl, maxEl);
        }

        function updateConnector(connector, minSlider, maxSlider) {
            if (!connector || !minSlider || !maxSlider) return;

            const range = parseInt(maxSlider.max) - parseInt(minSlider.min);
            const minVal = parseInt(minSlider.value) - parseInt(minSlider.min);
            const maxVal = parseInt(maxSlider.value) - parseInt(minSlider.min);
            
            const minPercent = (minVal / range) * 100;
            const maxPercent = (maxVal / range) * 100;
            
            // Position connector between the two thumbs
            // Account for the 9% offset and 82% width of the track
            const trackStart = 9;
            const trackWidth = 82;
            const adjustedMinPercent = trackStart + (minPercent * trackWidth / 100);
            const adjustedMaxPercent = trackStart + (maxPercent * trackWidth / 100);
            
            // Ensure connector is positioned exactly between the thumbs
            connector.style.left = `${adjustedMinPercent}%`;
            connector.style.width = `${adjustedMaxPercent - adjustedMinPercent}%`;
            
            // Debug logging for wind connector
            if (connector.id === 'windConnector') {
                console.log('Wind connector debug:', {
                    minValue: minSlider.value,
                    maxValue: maxSlider.value,
                    range: range,
                    minPercent: minPercent,
                    maxPercent: maxPercent,
                    left: `${adjustedMinPercent}%`,
                    width: `${adjustedMaxPercent - adjustedMinPercent}%`
                });
            }
        }

        function setupEventListeners() {
            // Enter key for search
            const cityInput = safeGetElement('cityInput');
            if (cityInput) {
                cityInput.addEventListener('keypress', (event) => {
                    if (event.key === 'Enter') {
                        getWeather();
                    }
                });

                // Show/hide clear button based on input content
                const updateClearButton = () => {
                    const clearBtn = safeGetElement('clearBtn');
                    if (clearBtn) {
                        const hasValue = cityInput.value.trim().length > 0;
                        clearBtn.style.display = hasValue ? 'flex' : 'none';
                    }
                };

                // Listen for input events (user typing)
                cityInput.addEventListener('input', updateClearButton);
                
                // Also listen for change events (programmatic changes)
                cityInput.addEventListener('change', updateClearButton);
                
                // Check initial state
                setTimeout(updateClearButton, 100);
            }
        }

        function updateAssessment() {
            const assessmentContent = safeGetElement('assessmentContent');
            if (!assessmentContent) return;

            try {
                const settings = getCurrentSettings();
                const activityIcons = {
                    cycling: '🚴',
                    running: '🏃',
                    golfing: '⛳',
                    hiking: '🥾',
                    swimming: '🏊',
                    climbing: '🧗',
                    mountainbike: '🚵'
                };
                const activityNames = {
                    cycling: 'Cycle',
                    running: 'Run',
                    golfing: 'Golf',
                    hiking: 'Hike',
                    swimming: 'Swim',
                    climbing: 'Climb',
                    mountainbike: 'Mountain Bike'
                };
                
                const selectedActivity = document.querySelector('.activity-card[aria-checked="true"]');
                // Default to cycling if no activity is selected
                const activity = selectedActivity ? selectedActivity.getAttribute('data-activity') : 'cycling';

                // Update the assessment section title based on selected activity
                try {
                    const assessmentTitleEl = document.querySelector('#assessmentSection h4');
                    if (assessmentTitleEl) {
                        const readableName = activityNames[activity] || 'Activity';
                        assessmentTitleEl.textContent = `📊 ${readableName} Assessment`;
                    }
                } catch (_) {}
                
                // Check if we have weather data and should show full assessment
                if (appState.globalWeatherData) {
                    // Re-run the full assessment with updated settings
                    assessCurrentWeather(appState.globalWeatherData, false);
                    return;
                }
                
                // If no weather data, just show settings
                let assessment = `
                    <div class="assessment-header">
                        <div class="assessment-icon">${activityIcons[activity]}</div>
                        <div class="assessment-title">${activityNames[activity]} Settings</div>
                    </div>
                    <div class="assessment-details">
                        <div class="detail-row">
                            <span class="detail-label">Temperature:</span>
                            <span class="detail-value">${settings.tempMin}°F - ${settings.tempMax}°F</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Wind Speed:</span>
                            <span class="detail-value">≤ ${settings.windMax} mph</span>
                        </div>
                `;
                
                // Add activity-specific details
                if (activity === 'golfing') {
                    const holeCard = document.querySelector('.option-card[aria-checked="true"]');
                    const holes = holeCard ? holeCard.getAttribute('data-value') : '18';
                    assessment += `
                        <div class="detail-row">
                            <span class="detail-label">Holes:</span>
                            <span class="detail-value">${holes}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Precipitation:</span>
                            <span class="detail-value">0% (Dry conditions required)</span>
                        </div>
                    `;
                } else if (activity === 'hiking') {
                    const mileCard = document.querySelector('.option-card[aria-checked="true"]');
                    const miles = mileCard ? mileCard.getAttribute('data-value') : '3';
                    assessment += `
                        <div class="detail-row">
                            <span class="detail-label">Distance:</span>
                            <span class="detail-value">${miles} mile${miles > 1 ? 's' : ''}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Precipitation:</span>
                            <span class="detail-value">${settings.precip}%</span>
                        </div>
                    `;
                } else {
                    assessment += `
                        <div class="detail-row">
                            <span class="detail-label">Precipitation:</span>
                            <span class="detail-value">${settings.precip}%</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Duration:</span>
                            <span class="detail-value">${activity === 'hiking' ? `${settings.duration} mile${settings.duration > 1 ? 's' : ''}` : `${settings.duration} hour${settings.duration > 1 ? 's' : ''}`}</span>
                        </div>
                    `;
                }
                
                assessment += `</div>`;
                
                assessmentContent.innerHTML = assessment;
            } catch (error) {
                console.error('Failed to update assessment:', error);
            }
        }

        function getCurrentSettings() {
            const selectedActivity = document.querySelector('.activity-card[aria-checked="true"]');
            let activity = 'cycling'; // default
            if (selectedActivity) {
                activity = selectedActivity.getAttribute('data-activity');
            }

            // Get activity-specific settings
            let precip = parseInt(document.getElementById('precipSlider')?.value || DEFAULT_SETTINGS.precip);
            let duration = parseInt(document.getElementById('durationSlider')?.value || DEFAULT_SETTINGS.duration);

            // Handle activity-specific settings
            switch (activity) {
                case 'cycling':
                    // Get stops from slider
                    const stopsSlider = document.getElementById('stopsSlider');
                    if (stopsSlider) {
                        // Add stops to settings (you can use this in assessment)
                        const stops = parseInt(stopsSlider.value);
                    }
                    break;
                case 'golfing':
                    precip = 0; // Golf should have 0% precipitation
                    break;
                case 'hiking':
                    // Get hike distance from slider
                    const hikeSlider = document.getElementById('hikeSlider');
                    if (hikeSlider) {
                        duration = parseInt(hikeSlider.value); // Use hike distance as duration
                    }
                    break;
            }

            return {
                activity: activity,
                tempMin: parseInt(document.getElementById('tempMin')?.value || DEFAULT_SETTINGS.tempMin),
                tempMax: parseInt(document.getElementById('tempMax')?.value || DEFAULT_SETTINGS.tempMax),
                windMax: parseInt(document.getElementById('windSlider')?.value || DEFAULT_SETTINGS.windMax),
                precip: precip,
                duration: duration
            };
        }



        // ===== GOOGLE SIGN-IN FUNCTIONS =====
        function initializeGoogleSignIn() {
            if (typeof google === 'undefined') {
                console.warn('Google Sign-In library not loaded');
                return;
            }

            try {
                google.accounts.id.initialize({
                    client_id: CONFIG.GOOGLE_CLIENT_ID,
                    callback: handleCredentialResponse,
                    auto_select: false,
                    cancel_on_tap_outside: true,
                });

                const signInBtn = safeGetElement('customSignInBtn');
                if (signInBtn) {
                    signInBtn.addEventListener('click', () => {
                        google.accounts.id.prompt();
                    });
                }

                checkExistingUser();
            } catch (error) {
                console.error('Failed to initialize Google Sign-In:', error);
            }
        }

        function handleCredentialResponse(response) {
            try {
                const userInfo = parseJwt(response.credential);
                
                appState.currentUser = {
                    id: userInfo.sub,
                    name: userInfo.name,
                    email: userInfo.email,
                    picture: userInfo.picture
                };

                localStorage.setItem('athletesBuddyUser', JSON.stringify(appState.currentUser));
                updateSignInUI(true);
                loadUserPreferences();
                
                console.log('User signed in:', appState.currentUser);
            } catch (error) {
                console.error('Failed to handle credential response:', error);
                showError('Sign-in failed. Please try again.');
            }
        }

        function signOut() {
            appState.currentUser = null;
            localStorage.removeItem('athletesBuddyUser');
            localStorage.removeItem('athletesBuddyPreferences');
            
            updateSignInUI(false);
            resetToDefaultSettings();
            
            console.log('User signed out');
        }

        function updateSignInUI(isSignedIn) {
            const signInContainer = safeGetElement('signInContainer');
            const userInfo = safeGetElement('userInfo');
            const userAvatar = safeGetElement('userAvatar');
            const userName = safeGetElement('userName');

            if (!signInContainer || !userInfo) return;

            if (isSignedIn && appState.currentUser) {
                signInContainer.classList.add('hide');
                userInfo.classList.add('show');
                
                if (userAvatar) userAvatar.src = appState.currentUser.picture;
                if (userName) userName.textContent = appState.currentUser.name;
                
                showWelcomeMessage(appState.currentUser.name);
            } else {
                signInContainer.classList.remove('hide');
                userInfo.classList.remove('show');
            }
        }

        function checkExistingUser() {
            try {
                const savedUser = localStorage.getItem('athletesBuddyUser');
                if (savedUser) {
                    appState.currentUser = JSON.parse(savedUser);
                    updateSignInUI(true);
                    loadUserPreferences();
                }
            } catch (error) {
                console.error('Failed to check existing user:', error);
                localStorage.removeItem('athletesBuddyUser');
            }
        }

        function showWelcomeMessage(name) {
            if (!name) return;

            const firstName = name.split(' ')[0];
            const welcomeDiv = document.createElement('div');
            welcomeDiv.style.cssText = `
                position: fixed; top: 20px; left: 50%; transform: translateX(-50%);
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white; padding: 12px 20px; border-radius: 25px;
                box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2); z-index: 1001;
                font-size: 14px; font-weight: 500; opacity: 0;
                transition: opacity 0.3s ease; pointer-events: none;
            `;
            welcomeDiv.textContent = `Welcome back, ${firstName}! 🏃‍♂️`;
            
            document.body.appendChild(welcomeDiv);
            
            setTimeout(() => welcomeDiv.style.opacity = '1', 100);
            
            setTimeout(() => {
                welcomeDiv.style.opacity = '0';
                setTimeout(() => {
                    if (document.body.contains(welcomeDiv)) {
                        document.body.removeChild(welcomeDiv);
                    }
                }, 300);
            }, CONFIG.WELCOME_MESSAGE_TIME);
        }

        function saveUserPreferences() {
            if (!appState.currentUser) return;

            try {
                const preferences = {
                    ...getCurrentSettings(),
                    lastCity: safeGetElement('cityInput')?.value || ''
                };

                localStorage.setItem('athletesBuddyPreferences', JSON.stringify(preferences));
            } catch (error) {
                console.error('Failed to save user preferences:', error);
            }
        }

        function loadUserPreferences() {
            if (!appState.currentUser) return;

            try {
                const savedPreferences = localStorage.getItem('athletesBuddyPreferences');
                if (!savedPreferences) return;

                const prefs = JSON.parse(savedPreferences);
                
                // Apply saved preferences with fallbacks
                const updates = {
                    tempMin: prefs.tempMin || DEFAULT_SETTINGS.tempMin,
                    tempMax: prefs.tempMax || DEFAULT_SETTINGS.tempMax,
                    windMin: prefs.windMin || DEFAULT_SETTINGS.windMin,
                    windMax: prefs.windMax || DEFAULT_SETTINGS.windMax,
                    precipSlider: prefs.precip || DEFAULT_SETTINGS.precip,
                    durationSlider: prefs.duration || DEFAULT_SETTINGS.duration
                };

                Object.entries(updates).forEach(([id, value]) => {
                    const el = safeGetElement(id);
                    if (el) {
                        el.value = value;
                        el.dispatchEvent(new Event('input'));
                    }
                });

                if (prefs.lastCity) {
                    const cityInput = safeGetElement('cityInput');
                    if (cityInput) cityInput.value = prefs.lastCity;
                }

                console.log('User preferences loaded');
            } catch (error) {
                console.error('Failed to load user preferences:', error);
                localStorage.removeItem('athletesBuddyPreferences');
            }
        }

        function resetToDefaultSettings() {
            Object.entries(DEFAULT_SETTINGS).forEach(([key, value]) => {
                const el = safeGetElement(key);
                if (el) {
                    el.value = value;
                    el.dispatchEvent(new Event('input'));
                }
            });

            const cityInput = safeGetElement('cityInput');
            if (cityInput) cityInput.value = '';
        }

        function setupPreferenceSaving() {
            const debouncedSave = debounce(saveUserPreferences, 500);
            
            const settingsElements = ['tempMin', 'tempMax', 'windSlider', 'precipSlider', 'durationSlider'];
            
            settingsElements.forEach(id => {
                const el = safeGetElement(id);
                if (el) {
                    el.addEventListener('change', () => {
                        if (appState.currentUser) debouncedSave();
                    });
                }
            });

            const cityInput = safeGetElement('cityInput');
            if (cityInput) {
                cityInput.addEventListener('change', () => {
                    if (appState.currentUser) debouncedSave();
                });
            }
        }

        // ===== UTILITY FUNCTIONS =====
        function parseJwt(token) {
            try {
                const base64Url = token.split('.')[1];
                const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
                const jsonPayload = decodeURIComponent(
                    window.atob(base64).split('').map(c => 
                        '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
                    ).join('')
                );
                return JSON.parse(jsonPayload);
            } catch (error) {
                console.error('Failed to parse JWT token:', error);
                throw new Error('Invalid token');
            }
        }

        // ===== LOCATION FUNCTIONS =====
        async function getCurrentLocation() {
            if (!navigator.geolocation) {
                showError('Geolocation is not supported by your browser');
                return;
            }

            showLoading();

            try {
                const position = await new Promise((resolve, reject) => {
                    navigator.geolocation.getCurrentPosition(resolve, reject, {
                        enableHighAccuracy: true,
                        timeout: 5000,
                        maximumAge: 0
                    });
                });

                const { latitude, longitude } = position.coords;
                const locationData = await fetchWithErrorHandling(
                    `${CONFIG.REVERSE_GEOCODING_API}?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`,
                    'Failed to get location name'
                );

                const locationName = locationData.city || locationData.locality || locationData.principalSubdivision;
                const admin = locationData.principalSubdivision;
                const countryName = locationData.countryName;
                const cityState = admin ? `${locationName}, ${admin}` : locationName;
                const displayName = countryName ? `${cityState}, ${countryName}` : cityState;

                const cityInput = safeGetElement('cityInput');
                if (cityInput) cityInput.value = displayName;

                updateCurrentLocationButton(displayName);
                await fetchWeatherForCoordinates(latitude, longitude, locationName, locationData.countryName);

            } catch (error) {
                console.error('Location error:', error);
                handleLocationError(error);
            }
        }

        function handleLocationError(error) {
            const errorMessages = {
                1: 'Location access denied. Please enable location services in your browser settings.',
                2: 'Could not determine your location. Please check your device\'s location settings.',
                3: 'Location request timed out. Please check your internet connection and try again.',
                TypeError: 'Network error. Please check your internet connection.'
            };

            const message = errorMessages[error.code] || errorMessages[error.name] || 
                           'Failed to get current location. Please try again or enter city name manually.';
            
            showError(message);
        }

        function updateCurrentLocationButton(displayName) {
            const presetCities = document.querySelector('.preset-cities');
            if (!presetCities) return;

            let currentLocBtn = document.getElementById('currentLocBtn');
            
            if (!currentLocBtn) {
                currentLocBtn = document.createElement('button');
                currentLocBtn.id = 'currentLocBtn';
                currentLocBtn.className = 'preset-btn current-loc-btn';
                currentLocBtn.addEventListener('click', () => {
                    const cityInput = safeGetElement('cityInput');
                    if (cityInput) {
                        cityInput.value = displayName;
                        getWeather();
                    }
                });
                presetCities.appendChild(currentLocBtn);
            }
            
            currentLocBtn.innerHTML = `📍 ${displayName}`;
        }

        async function fetchWeatherForCoordinates(latitude, longitude, locationName, country) {
            try {
                const [weatherData, airQualityData] = await Promise.all([
                    fetchWithErrorHandling(
                        `${CONFIG.WEATHER_API}?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,wind_direction_10m,weather_code,visibility&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code,is_day,soil_moisture_0_1cm,soil_moisture_1_3cm,soil_moisture_3_9cm,precipitation_probability,precipitation,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto&temperature_unit=fahrenheit&wind_speed_unit=mph&forecast_days=5`,
                        'Failed to fetch weather data'
                    ),
                    fetchWithErrorHandling(
                        `${CONFIG.AIR_QUALITY_API}?latitude=${latitude}&longitude=${longitude}&current=us_aqi`,
                        'Failed to fetch air quality data'
                    ).catch(() => ({ current: { us_aqi: 'N/A' } }))
                ]);

                const displayName = country ? `${locationName}, ${country}` : locationName;
                const transformedData = {
                    name: locationName,
                    displayName,
                    sys: { country },
                    main: {
                        temp: weatherData.current.temperature_2m,
                        feels_like: weatherData.current.apparent_temperature,
                        humidity: weatherData.current.relative_humidity_2m
                    },
                    weather: [{
                        description: getWeatherDescription(weatherData.current.weather_code),
                        icon: getWeatherIcon(weatherData.current.weather_code)
                    }],
                    wind: {
                        speed: weatherData.current.wind_speed_10m,
                        direction: weatherData.current.wind_direction_10m
                    },
                    visibility: weatherData.current.visibility,
                    airQuality: airQualityData.current?.us_aqi || 'N/A',
                    hourly: weatherData.hourly,
                    daily: weatherData.daily,
                    timezone: weatherData.timezone
                };

                displayWeather(transformedData);
                appState.globalWeatherData = transformedData;

            } catch (error) {
                console.error('Weather fetch error:', error);
                showError('Failed to fetch weather data');
            }
        }

        // ===== PRESET CITY FUNCTIONS =====
        function searchCity(cityName) {
            const cityInput = safeGetElement('cityInput');
            if (cityInput) {
                cityInput.value = cityName;
                // Trigger clear button update
                const clearBtn = safeGetElement('clearBtn');
                if (clearBtn) {
                    clearBtn.style.display = cityName.trim() ? 'flex' : 'none';
                }
                getWeather();
            }
        }

        // ===== RIDE ASSESSMENT FUNCTIONS =====
        function assessCurrentWeather(weatherData, isInitial = true) {
            const assessmentContent = safeGetElement('assessmentContent');
            if (!assessmentContent) return;

            if (isInitial) {
                appState.globalWeatherData = weatherData;
            }

            const settings = getCurrentSettings();
            const currentTemp = Math.round(weatherData.main.temp);
            const currentWind = Math.round(weatherData.wind.speed);
            const currentAQI = weatherData.airQuality;
            const currentPrecip = weatherData.hourly.precipitation_probability[0] || 0;
            
            // Convert AQI text to number for comparison
            const aqiLabels = ['Good', 'Moderate', 'Unhealthy (Sensitive)', 'Unhealthy', 'Very Unhealthy'];
            const currentAQINum = typeof currentAQI === 'string' ? aqiLabels.indexOf(currentAQI) + 1 : 1;
            
            // Calculate comprehensive scores (0-100, higher is better)
            let tempScore = 100;
            if (currentTemp < settings.tempMin || currentTemp > settings.tempMax) {
                const distanceFromRange = Math.min(
                    Math.abs(currentTemp - settings.tempMin),
                    Math.abs(currentTemp - settings.tempMax)
                );
                tempScore = Math.max(0, 100 - distanceFromRange * 3);
            }
            
            let windScore = 100;
            if (currentWind > settings.windMax) {
                const distanceFromRange = Math.abs(currentWind - settings.windMax);
                windScore = Math.max(0, 100 - distanceFromRange * 4);
            }
            
            const aqiScore = Math.max(0, 100 - Math.abs(currentAQINum - settings.aqi) * 20);
            
            let precipScore = 100;
            if (currentPrecip > settings.precip) {
                precipScore = Math.max(0, 100 - (currentPrecip - settings.precip) * 2);
            }
            
            const overallScore = Math.round((tempScore + windScore + aqiScore + precipScore) / 4);

            // Analyze hourly forecast for ideal conditions
            const hourlyAnalysis = analyzeHourlyConditions(weatherData, settings);
            
            let assessment = buildAssessmentHTML(overallScore, currentTemp, currentWind, currentAQI, currentPrecip, settings);
            
            if (hourlyAnalysis.length > 0) {
                assessment += `<div class="timeline-scroll-container">`;
                assessment += buildTimelineHTML(hourlyAnalysis, weatherData);
                assessment += `</div>`;
            }

            assessmentContent.innerHTML = assessment;
            
            // Initialize mobile timeline
            initializeMobileTimeline();
        }

        function analyzeHourlyConditions(weatherData, settings) {
            const hourlyAnalysis = [];
            
            if (!weatherData.hourly || !weatherData.hourly.time) return hourlyAnalysis;

            const hourlyTimes = weatherData.hourly.time;
            const hourlyTemps = weatherData.hourly.temperature_2m;
            const timezone = weatherData.timezone;
            
            for (let i = 0; i < Math.min(120, hourlyTimes.length); i++) {
                const temp = hourlyTemps[i];
                const time = new Date(hourlyTimes[i]);
                
                // Calculate which day this hour belongs to (0 = today, 1 = tomorrow, 2-4 = following days)
                const startDate = new Date(hourlyTimes[0]);
                const dayDiff = Math.floor((time.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
                const dayIndex = Math.min(dayDiff, weatherData.daily.sunrise.length - 1);
                
                // Get sunrise and sunset times for the correct day
                const sunrise = new Date(weatherData.daily.sunrise[dayIndex]);
                const sunset = new Date(weatherData.daily.sunset[dayIndex]);

                const isDaylight = time >= sunrise && time <= sunset;
                const isIdealTemp = temp >= settings.tempMin && temp <= settings.tempMax;
                const precipProb = weatherData.hourly.precipitation_probability[i] || 0;
                const isIdealPrecip = precipProb <= settings.precip;
                
                const isIdeal = isIdealTemp && isDaylight && isIdealPrecip;
                
                let reason = '';
                if (!isIdeal) {
                    if (!isDaylight) {
                        reason = 'dark outside';
                    } else if (!isIdealPrecip) {
                        reason = 'rain risk';
                    } else if (temp < settings.tempMin) {
                        reason = 'too cold';
                    } else {
                        reason = 'too hot';
                    }
                }
                
                hourlyAnalysis.push({
                    time: time,
                    temp: temp,
                    isIdeal: isIdeal,
                    reason: reason,
                    dayIndex: dayIndex
                });
            }
            
            return hourlyAnalysis;
        }

        function buildAssessmentHTML(overallScore, currentTemp, currentWind, currentAQI, currentPrecip, settings) {
            return '';
        }

        function buildTimelineHTML(hourlyAnalysis, weatherData) {
            let timelineHTML = `<div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #eee;">`;
            
            const settings = getCurrentSettings();
            const minDuration = settings.duration || 1;
            
            // Group data by day
            const daysData = {};
            hourlyAnalysis.forEach(hour => {
                const dayKey = hour.time.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
                if (!daysData[dayKey]) {
                    daysData[dayKey] = [];
                }
                daysData[dayKey].push(hour);
            });
            
            // Calculate ideal hours for each day
            const dailyIdealHours = {};
            Object.keys(daysData).forEach(dayKey => {
                const dayHours = daysData[dayKey];
                const idealHours = dayHours.filter(h => h.isIdeal).length;
                dailyIdealHours[dayKey] = idealHours;
            });
            


            // Create 5-day timeline side by side
            timelineHTML += `<div style="margin-bottom: 20px;">
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px; margin-top: 15px;">
                    <!-- Hydration Recommendation -->
                    <div style="background: rgba(52, 152, 219, 0.1); padding: 15px; border-radius: 8px; border: 1px solid rgba(52, 152, 219, 0.2);">
                        <h5 style="color: #3498db; margin: 0 0 10px 0; font-size: 0.9rem; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 8px;">
                            💧 Hydration Recommendation
                        </h5>
                        <p style="color: #333; margin: 0; font-size: 0.85rem; line-height: 1.4;">
                            ${(() => {
                                const selectedActivity = document.querySelector('.activity-card[aria-checked=\"true\"]');
                                const activity = selectedActivity ? selectedActivity.getAttribute('data-activity') : 'cycling';
                                if (activity === 'golfing') {
                                    const holeCard = document.querySelector('.option-card[aria-checked=\"true\"]');
                                    const holes = holeCard ? holeCard.getAttribute('data-value') : '18';
                                    if (holes === '9') {
                                        return 'Bring <strong>1–2 liters of water</strong> for 9 holes.';
                                    }
                                    return 'Bring <strong>2–4 liters of water</strong> for 18 holes.';
                                }
                                const liters = Math.round(settings.duration * 0.75 * 10) / 10;
                                return `Bring <strong>${liters} liters of water</strong> for your ${settings.duration} hour${settings.duration > 1 ? 's' : ''} session (≈0.75L/hr).`;
                            })()}
                        </p>
                    </div>
                    
                    <!-- Calories Recommendation -->
                    <div style="background: rgba(46, 204, 113, 0.1); padding: 15px; border-radius: 8px; border: 1px solid rgba(46, 204, 113, 0.2);">
                        <h5 style="color: #2ecc71; margin: 0 0 10px 0; font-size: 0.9rem; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 8px;">
                            🍎 Calories Recommendation
                        </h5>
                        <p style="color: #333; margin: 0; font-size: 0.85rem; line-height: 1.4;">${getCaloriesRecommendationByActivity(settings)}</p>
                    </div>
                    
                    <!-- Clothing Recommendation -->
                    <div style="background: rgba(155, 89, 182, 0.1); padding: 15px; border-radius: 8px; border: 1px solid rgba(155, 89, 182, 0.2);">
                        <h5 style="color: #9b59b6; margin: 0 0 10px 0; font-size: 0.9rem; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 8px;">
                            👕 Clothing Recommendation
                        </h5>
                        <p style="color: #333; margin: 0; font-size: 0.85rem; line-height: 1.4;">${getClothingRecommendationByActivity(weatherData, settings)}</p>
                    </div>
                    
                    ${(() => {
                        const selectedActivity = document.querySelector('.activity-card[aria-checked=\"true\"]');
                        const activity = selectedActivity ? selectedActivity.getAttribute('data-activity') : 'cycling';
                        if (activity === 'golfing') return '';
                        return `
                        <div style="background: rgba(241, 196, 15, 0.1); padding: 15px; border-radius: 8px; border: 1px solid rgba(241, 196, 15, 0.2);">
                            <h5 style="color: #f1c40f; margin: 0 0 10px 0; font-size: 0.9rem; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 8px;">
                                🔦 Equipment Recommendation
                            </h5>
                            <p style="color: #333; margin: 0; font-size: 0.85rem; line-height: 1.4;">${getEquipmentRecommendationByActivity(weatherData)}</p>
                        </div>`;
                    })()}
                </div>
            </div>`;

            // Insert Golf Course selector between recommendations and timeline when Golf is selected
            (function addGolfCourseSelector(){
                try {
                    const selectedActivity = document.querySelector('.activity-card[aria-checked="true"]');
                    const activity = selectedActivity ? selectedActivity.getAttribute('data-activity') : 'cycling';
                    if (activity !== 'golfing') return;
                    timelineHTML += `
                    <div class="golf-course-selector" style="margin: 12px 0 6px 0; text-align: center;">
                        <button class="preset-btn" onclick="openGolfCourses()" title="Find Nearby Golf Courses">Find Local Golf Courses</button>
                    </div>`;
                } catch (e) { /* noop */ }
            })();

            // Insert Hiking trail sources selector when Hiking is selected
            (function addHikingSelectors(){
                try {
                    const selectedActivity = document.querySelector('.activity-card[aria-checked="true"]');
                    const activity = selectedActivity ? selectedActivity.getAttribute('data-activity') : 'cycling';
                    if (activity !== 'hiking') return;
                    timelineHTML += `
                    <div class="hiking-sources-selector" style="margin: 8px 0; text-align: center; display: flex; gap: 8px; justify-content: center; flex-wrap: wrap;">
                        <button class="preset-btn" onclick="openHikingSite('hikingproject')" title="Hiking Project trails near you">Hiking Project</button>
                        <button class="preset-btn" onclick="openHikingSite('gaia')" title="Gaia GPS search near you">Gaia GPS</button>
                    </div>`;
                } catch (e) { /* noop */ }
            })();

            // Insert MTB trail sources selector when Mountain Bike is selected
            (function addMTBSelectors(){
                try {
                    const selectedActivity = document.querySelector('.activity-card[aria-checked="true"]');
                    const activity = selectedActivity ? selectedActivity.getAttribute('data-activity') : 'cycling';
                    if (activity !== 'mountainbike') return;
                    timelineHTML += `
                    <div class="mtb-sources-selector" style="margin: 8px 0; text-align: center; display: flex; gap: 8px; justify-content: center; flex-wrap: wrap;">
                        <button class="preset-btn" onclick="openMTBSite('mtbproject')" title="MTB Project trails near you">MTB Project</button>
                        <button class="preset-btn" onclick="openMTBSite('trailforks')" title="Trailforks trails near you">Trailforks</button>
                    </div>`;
                } catch (e) { /* noop */ }
            })();

            // Insert Swim options selector when Swimming is selected
            (function addSwimOptionsSelector(){
                try {
                    const selectedActivity = document.querySelector('.activity-card[aria-checked="true"]');
                    const activity = selectedActivity ? selectedActivity.getAttribute('data-activity') : 'cycling';
                    if (activity !== 'swimming') return;
                    timelineHTML += `
                    <div class="swim-options-selector" style="margin: 12px 0 6px 0; text-align: center; display: flex; gap: 8px; justify-content: center; flex-wrap: wrap;">
                        <button class="preset-btn" onclick="openSwimOptions('open_water')" title="Open water swimming near you">Open Water</button>
                        <button class="preset-btn" onclick="openSwimOptions('beach')" title="Nearby beaches">Beaches</button>
                        <button class="preset-btn" onclick="openSwimOptions('outdoor_pool')" title="Outdoor pools nearby">Outdoor Pools</button>
                    </div>`;
                } catch (e) { /* noop */ }
            })();

            // Insert Scuba Dive helper links when Scuba is selected
            (function addScubaSelectors(){
                try {
                    const selectedActivity = document.querySelector('.activity-card[aria-checked="true"]');
                    const activity = selectedActivity ? selectedActivity.getAttribute('data-activity') : 'cycling';
                    if (activity !== 'scubadive') return;
                    timelineHTML += `
                    <div class="scuba-sources-selector" style="margin: 8px 0; text-align: center; display: flex; gap: 8px; justify-content: center; flex-wrap: wrap;">
                        <button class="preset-btn" onclick="openScubaLink('tide')" title="Local tide charts">Tide Charts</button>
                        <button class="preset-btn" onclick="openScubaLink('wind')" title="Wind and waves forecast">Wind Forecast</button>
                        <button class="preset-btn" onclick="openScubaLink('shops')" title="Nearby dive shops">Dive Shops</button>
                    </div>`;
                } catch (e) { /* noop */ }
            })();
            // If swimming and a water location is selected, show water info panel
            (function addWaterInfo(){
                try {
                    const selectedActivity = document.querySelector('.activity-card[aria-checked="true"]');
                    const activity = selectedActivity ? selectedActivity.getAttribute('data-activity') : 'cycling';
                    if (activity !== 'swimming' || !appState.selectedWaterLocation) return;
                    const name = appState.selectedWaterLocation.name || 'Selected Water';
                    const water = appState.waterData || {};
                    const tempC = water.temperatureC ?? '--';
                    const tempF = tempC === '--' ? '--' : Math.round((tempC * 9/5) + 32);
                    const quality = water.quality || 'Unknown';
                    const advisory = water.advisory ? `<div style="color:#c0392b; font-weight:600;">Advisory: ${water.advisory}</div>` : '';
                    timelineHTML += `
                    <div class="water-info" style="margin: 10px 0 10px 0; padding: 12px; background: #e8f7ff; border: 1px solid #bfe6fb; border-radius: 8px;">
                        <div style="display:flex; justify-content: space-between; align-items:center;">
                            <div style="font-weight:700; color:#2c3e50;">🏊 Water Info: ${name}</div>
                            <div style="color:#2c3e50;">Temp: <strong>${tempF}°F</strong> (${tempC}°C) • Quality: <strong>${quality}</strong></div>
                        </div>
                        ${advisory}
                    </div>`;
                } catch (e) { /* noop */ }
            })();

            timelineHTML += `<div style="margin-bottom: 15px;">
                <h4 style="color: #333; margin: 0 0 10px 0; font-size: 1rem; font-weight: 600; text-align: center; padding: 15px 0;">
                    📅 Ideal Weather Timeline
                </h4>
            </div>`;
            // Add mobile day selector buttons right after title
            const dayLabels = ['Today', 'Tomorrow', 'Day 3', 'Day 4', 'Day 5'];
            let buttonsHTML = '<div class="mobile-day-selector" style="display: none; margin-bottom: 20px;">';
            for (let i = 0; i < Math.min(5, Object.keys(daysData).length); i++) {
                buttonsHTML += `<button class="day-btn ${i === 0 ? 'active' : ''}" data-day="${i}" onclick="showMobileDay(${i})">${dayLabels[i]}</button>`;
            }
            buttonsHTML += '</div>';
            timelineHTML += buttonsHTML;
            timelineHTML += `<div class="daily-timeline" style="height: 400px;">`;
            timelineHTML += `<div class="timeline-hours" style="height: 400px; display: flex; gap: 20px; white-space: nowrap;">`;
            
            // Create timeline for each day side by side
            Object.keys(daysData).forEach((dayKey, dayIndex) => {
                const dayHours = daysData[dayKey];
                
                // Create day container with data attribute for mobile switching
                timelineHTML += `<div class="timeline-day" data-day="${dayIndex}" style="flex: 1; position: relative; height: 100%; border-right: 1px solid #eee; padding-right: 10px;">`;
                
                // Add day header (back to original position) - only for desktop
                timelineHTML += `
                    <div class="desktop-day-header" style="position: absolute; top: -40px; left: 0; right: 0; font-size: 0.9rem; font-weight: 600; color: #333; text-align: center; margin: 0 auto;">
                        ${dayKey}
                    </div>
                `;
                
                // Group consecutive periods for this day
                const periods = groupConsecutivePeriods(dayHours);
                
                periods.forEach(period => {
                    const startHour = period.start.getHours() + period.start.getMinutes()/60;
                    const endHour = period.end.getHours() + period.end.getMinutes()/60;
                    let startPercent = (startHour / 24) * 100;
                    let endPercent = (endHour / 24) * 100;
                    // Slight overlap to avoid visible gaps due to rounding
                    const overlap = 1.0; // percent of column height (increased to reduce visible gaps)
                    startPercent = Math.max(0, startPercent - overlap/2);
                    endPercent = Math.min(100, endPercent + overlap/2);
                    const height = Math.max(4, endPercent - startPercent);

                    let periodClass = 'period-ideal';
                    let label = 'Good';
                    let duration = '';
                    
                    // Calculate duration for display
                    const durationHours = (period.end.getTime() - period.start.getTime()) / (1000 * 60 * 60);
                    if (durationHours >= 1) {
                        duration = ` (${Math.round(durationHours)}h)`;
                    }
                    
                    if (!period.isIdeal) {
                        if (period.reason === 'dark outside') {
                            periodClass = 'period-dark';
                            label = 'Dark';
                        } else if (period.reason.includes('rain risk')) {
                            periodClass = 'period-rain';
                            label = 'Rain';
                        } else if (period.reason.includes('cold')) {
                            periodClass = 'period-cold';
                            label = 'Cold';
                        } else {
                            periodClass = 'period-hot';
                            label = 'Hot';
                        }
                    }

                    timelineHTML += `
                        <div class="timeline-period ${periodClass}" 
                             style="position: absolute; top: ${startPercent}%; height: ${height}%; font-size: 0.65rem; font-weight: 600; display: flex; align-items: center; justify-content: center; min-height: 8px; padding: 1px 4px; margin: 0; border-radius: 3px; z-index: 3; left: 0; right: 0;">
                            <div style="text-align: center; line-height: 1.0; text-shadow: 0 1px 2px rgba(0, 0, 0, 0.6); font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                                ${label}${duration}
                            </div>
                        </div>
                    `;
                });
                
                // Add sunrise and sunset markers for this day
                if (weatherData.daily && weatherData.daily.sunrise && weatherData.daily.sunset) {
                    const sunrise = new Date(weatherData.daily.sunrise[dayIndex] || weatherData.daily.sunrise[0]);
                    const sunset = new Date(weatherData.daily.sunset[dayIndex] || weatherData.daily.sunset[0]);
                    
                    const sunriseHour = sunrise.getHours() + sunrise.getMinutes()/60;
                    const sunsetHour = sunset.getHours() + sunset.getMinutes()/60;
                    const sunrisePercent = (sunriseHour / 24) * 100;
                    const sunsetPercent = (sunsetHour / 24) * 100;
                    
                    // Only show sunrise/sunset icons for today (day 0)
                    if (dayIndex === 0) {
                        timelineHTML += `
                            <div class="timeline-sunrise-marker" style="position: absolute; top: ${sunrisePercent}%; left: -40px; font-size: 0.7rem; color: #f39c12; z-index: 10; background: rgba(255, 255, 255, 0.95); padding: 4px 6px; border-radius: 4px; border: 1px solid rgba(243, 156, 18, 0.3);">
                                🌅
                            </div>
                            <div class="timeline-sunset-marker" style="position: absolute; top: ${sunsetPercent}%; left: -40px; font-size: 0.7rem; color: #e67e22; z-index: 10; background: rgba(255, 255, 255, 0.95); padding: 4px 6px; border-radius: 4px; border: 1px solid rgba(230, 103, 34, 0.3);">
                                🌇
                            </div>
                        `;
                    }
                    
                }
                

                
                // Add time markers - only for first day on desktop, all days on mobile
                const shouldAddMarkers = dayIndex === 0; // Will be overridden by CSS for mobile
                if (shouldAddMarkers) {
                    for (let hour = 0; hour <= 23; hour += 6) {
                        const markerTop = (hour / 24) * 100;
                        const timeLabel = hour === 0 ? '12 AM' : 
                                        hour === 12 ? '12 PM' : 
                                        hour > 12 ? `${hour-12} PM` : 
                                        `${hour} AM`;
                        timelineHTML += `
                            <div class="hour-marker" style="position: absolute; top: ${markerTop}%; left: -80px; font-size: 0.7rem; color: #666; background: rgba(255, 255, 255, 0.9); padding: 2px 4px; border-radius: 3px;">
                                ${timeLabel}
                            </div>
                        `;
                    }
                }
                
                // Add mobile-specific hour markers for all days (hidden on desktop)
                for (let hour = 0; hour <= 23; hour += 6) {
                    const markerTop = (hour / 24) * 100;
                    const timeLabel = hour === 0 ? '12 AM' : 
                                    hour === 12 ? '12 PM' : 
                                    hour > 12 ? `${hour-12} PM` : 
                                    `${hour} AM`;
                    timelineHTML += `
                        <div class="mobile-hour-marker" style="position: absolute; top: ${markerTop}%; left: -60px; font-size: 0.7rem; color: #666; background: rgba(255, 255, 255, 0.95); padding: 4px 6px; border-radius: 4px; border: 1px solid #e0e0e0; display: none;">
                            ${timeLabel}
                        </div>
                    `;
                }
                
                // Add mobile current time marker for this day (only for day 0)
                if (dayIndex === 0) {
                    const now = getCurrentTimeInTimezone(weatherData.timezone);
                    const currentHour = now.getHours() + now.getMinutes()/60;
                    const currentPercent = (currentHour / 24) * 100;
                    
                    timelineHTML += `
                        <div class="mobile-current-line" style="position: absolute; top: ${currentPercent}%; left: 0; width: 100%; height: 3px; background: #e74c3c; z-index: 25; display: none;">
                        </div>
                    `;
                }
                
                // Add sunrise and sunset lines for this day
                if (weatherData.daily && weatherData.daily.sunrise && weatherData.daily.sunset) {
                    const sunrise = new Date(weatherData.daily.sunrise[dayIndex] || weatherData.daily.sunrise[0]);
                    const sunset = new Date(weatherData.daily.sunset[dayIndex] || weatherData.daily.sunset[0]);
                    
                    const sunriseHour = sunrise.getHours() + sunrise.getMinutes()/60;
                    const sunsetHour = sunset.getHours() + sunset.getMinutes()/60;
                    const sunrisePercent = (sunriseHour / 24) * 100;
                    const sunsetPercent = (sunsetHour / 24) * 100;
                    
                    timelineHTML += `
                        <div class="timeline-sunrise-line" style="position: absolute; top: ${sunrisePercent}%; left: 0; right: 0; height: 2px; background: #000; z-index: 1;"></div>
                        <div class="timeline-sunset-line" style="position: absolute; top: ${sunsetPercent}%; left: 0; right: 0; height: 2px; background: #000; z-index: 1;"></div>
                    `;
                }
                

                
                // Add desktop current time marker only for the first day (today)
                if (dayIndex === 0) {
                    const now = getCurrentTimeInTimezone(weatherData.timezone);
                    const currentHour = now.getHours() + now.getMinutes()/60;
                    const startDate = new Date(hourlyAnalysis[0]?.time || Date.now());
                    const dayDiff = Math.floor((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
                    const currentPercent = (currentHour / 24) * 100;
                    
                    // Only show current time line for today - desktop only
                    if (dayDiff === 0) {
                        timelineHTML += `
                            <div class="timeline-current-line" style="position: absolute; top: ${currentPercent}%; left: 0; right: 0; height: 3px; background: #e74c3c; z-index: 15;"></div>
                        `;
                    }
                }
                
                timelineHTML += `</div>`;
            });

            timelineHTML += `</div></div>`;
            
            // Combine Trail Conditions into the same card below the timeline
            try {
                const currentActivity = (document.querySelector('.activity-card[aria-checked="true"]')?.getAttribute('data-activity')) || 'cycling';
                if (currentActivity !== 'swimming' && currentActivity !== 'climbing') {
                    timelineHTML += buildSoilConditionsHTML(weatherData);
                }
            } catch(_) {}
            
            timelineHTML += `</div>`;
            
            return timelineHTML;
        }

        function getLightRecommendation(weatherData) {
            if (!weatherData || !weatherData.daily) {
                return "Bring front and rear lights for visibility and safety.";
            }

            const now = getCurrentTimeInTimezone(weatherData.timezone);
            const currentHour = now.getHours();
            const currentDate = now.toDateString();
            
            // Get today's sunrise and sunset times
            const sunrise = new Date(weatherData.daily.sunrise[0]);
            const sunset = new Date(weatherData.daily.sunset[0]);
            const sunriseHour = sunrise.getHours();
            const sunsetHour = sunset.getHours();
            
            // Check if it's currently dark or will be dark during typical ride times
            const isCurrentlyDark = currentHour < sunriseHour || currentHour >= sunsetHour;
            const isEarlyMorning = currentHour >= 5 && currentHour < 8;
            const isEvening = currentHour >= 17 && currentHour < 20;
            const isNightTime = currentHour >= 20 || currentHour < 6;
            
            // Check weather conditions that might affect visibility
            const currentPrecip = weatherData.hourly.precipitation_probability[0] || 0;
            const currentVisibility = weatherData.visibility || 10;
            const isLowVisibility = currentVisibility < 5;
            const isRainy = currentPrecip > 30;
            
            if (isCurrentlyDark || isNightTime) {
                return "<strong>Essential:</strong> Front and rear lights required. Use high-visibility lights for maximum safety.";
            } else if (isEarlyMorning || isEvening) {
                return "<strong>Recommended:</strong> Front and rear lights for low-light conditions during sunrise/sunset.";
            } else if (isLowVisibility || isRainy) {
                return "<strong>Advised:</strong> Front and rear lights recommended due to poor visibility conditions.";
            } else {
                return "<strong>Optional:</strong> Consider lights for early morning or evening rides. Always bring lights for safety.";
            }
        }

        function getClothingRecommendation(weatherData, settings) {
            if (!weatherData || !weatherData.main) {
                return "Wear moisture-wicking clothing and consider layers for temperature changes. Don't forget your helmet and cycling gloves for safety.";
            }

            const currentTemp = Math.round(weatherData.main.temp);
            const currentPrecip = weatherData.hourly.precipitation_probability[0] || 0;
            const windSpeed = Math.round(weatherData.wind.speed);
            
            // Check temperature conditions
            const isCold = currentTemp < settings.tempMin;
            const isHot = currentTemp > settings.tempMax;
            const isVeryCold = currentTemp < 40;
            const isVeryHot = currentTemp > 85;
            const isRainy = currentPrecip > 30;
            const isWindy = windSpeed > 15;
            
            if (isVeryCold) {
                return "<strong>Bundle up:</strong> Wear thermal base layers, insulated cycling jacket, thermal gloves, and warm socks. Consider windproof outer layer for wind protection.";
            } else if (isCold) {
                return "<strong>Layer up:</strong> Wear base layer, long-sleeve jersey, cycling jacket, and full-finger gloves. Don't forget your helmet and cycling gloves.";
            } else if (isVeryHot) {
                return "<strong>Stay cool:</strong> Wear lightweight, breathable cycling jersey and shorts. Consider arm sleeves for sun protection. Stay hydrated!";
            } else if (isHot) {
                return "<strong>Light layers:</strong> Wear moisture-wicking jersey and shorts. Consider arm sleeves and don't forget your helmet and cycling gloves.";
            } else if (isRainy) {
                return "<strong>Rain ready:</strong> Wear waterproof jacket and pants. Consider shoe covers and waterproof gloves. Don't forget your helmet.";
            } else if (isWindy) {
                return "<strong>Wind protection:</strong> Wear windproof jacket and consider thermal layers underneath. Don't forget your helmet and cycling gloves.";
            } else {
                return "<strong>Comfortable:</strong> Wear moisture-wicking clothing and consider layers for temperature changes. Don't forget your helmet and cycling gloves for safety.";
            }
        }

        // ===== ACTIVITY-SPECIFIC RECOMMENDATIONS =====
        function getSelectedActivityKey() {
            const selectedActivity = document.querySelector('.activity-card[aria-checked="true"]');
            return selectedActivity ? selectedActivity.getAttribute('data-activity') : 'cycling';
        }

        function getHydrationRecommendationByActivity(weatherData, settings) {
            const activity = getSelectedActivityKey();
            if (activity === 'golfing') {
                const holeCard = document.querySelector('.option-card[aria-checked="true"]');
                const holes = holeCard ? holeCard.getAttribute('data-value') : '18';
                return holes === '9' ? 'Bring <strong>1–2 liters of water</strong> for 9 holes.'
                                      : 'Bring <strong>2–4 liters of water</strong> for 18 holes.';
            }
            const hours = settings.duration || 1;
            let perHour = 0.75;
            if (activity === 'running' || activity === 'hiking' || activity === 'mountainbike' || activity === 'climbing') perHour = 0.8;
            if (activity === 'swimming') perHour = 0.4;
            const liters = Math.max(0.3, Math.round(hours * perHour * 10) / 10);
            const label = activity === 'swimming' ? 'session' : 'session';
            return `Bring <strong>${liters} liters of water</strong> for your ${hours} hour${hours > 1 ? 's' : ''} ${label} (≈${perHour}L/hr).`;
        }

        function getCaloriesRecommendationByActivity(settings) {
            const activity = getSelectedActivityKey();
            const hours = settings.duration || 1;
            let range = [300, 600];
            if (activity === 'running') range = [500, 900];
            else if (activity === 'hiking') range = [300, 600];
            else if (activity === 'golfing') range = [200, 400];
            else if (activity === 'swimming') range = [400, 700];
            else if (activity === 'climbing') range = [400, 700];
            const low = range[0] * hours;
            const high = range[1] * hours;
            return `Consume <strong>${low}-${high} calories</strong> for your ${hours} hour${hours > 1 ? 's' : ''} ${activity} (${range[0]}–${range[1]} kcal/hr).`;
        }

        function getClothingRecommendationByActivity(weatherData, settings) {
            const activity = getSelectedActivityKey();
            const t = Math.round(weatherData?.main?.temp ?? 65);
            const precipProb = weatherData?.hourly?.precipitation_probability?.[0] ?? 0;
            const windy = (weatherData?.wind?.speed ?? 0) > 15;

            if (activity === 'running') {
                if (t < 40) return '<strong>Cold run:</strong> Thermal base, long-sleeve, tights, gloves, beanie.';
                if (t < 55) return '<strong>Cool run:</strong> Long-sleeve or light jacket, tights/shorts combo.';
                if (t > 85) return '<strong>Hot run:</strong> Singlet, lightweight shorts, cap, sunscreen. Hydrate well!';
                if (t > 70) return '<strong>Warm run:</strong> Short-sleeve, shorts, cap.';
                return '<strong>Comfortable run:</strong> Short/long-sleeve based on preference, shorts.';
            }

            if (activity === 'golfing') {
                // Golf-specific suggestions, no helmet/gloves note
                if (precipProb > 30) return '<strong>Rain ready:</strong> Waterproof jacket, water-resistant pants, soft spikes, towel in bag. Consider umbrella.';
                if (t < 45) return '<strong>Cold round:</strong> Thermal base layer, mid-layer, windproof jacket, beanie, hand warmers.';
                if (t < 60) return '<strong>Cool round:</strong> Long-sleeve polo or light jacket, pants, hat.';
                if (t > 90) return '<strong>Hot round:</strong> Lightweight polo, shorts, breathable hat, sunscreen. Hydrate well!';
                if (t > 75) return '<strong>Warm round:</strong> Polo, shorts, cap. Consider sun sleeves.';
                if (windy) return '<strong>Breezy:</strong> Add a light windbreaker over polo.';
                return '<strong>Comfortable:</strong> Polo and shorts/pants with cap; dress in breathable layers.';
            }

            if (activity === 'hiking') {
                if (precipProb > 30) return '<strong>Wet trail:</strong> Waterproof shell, quick‑dry layers, waterproof boots, gaiters.';
                if (t < 32) return '<strong>Cold:</strong> Insulating mid‑layer, thermal base, windproof shell, beanie, gloves, insulated boots.';
                if (t < 50) return '<strong>Cool:</strong> Base + fleece or light puffy, hiking pants, beanie optional.';
                if (t > 90) return '<strong>Hot:</strong> Ultralight breathable shirt, shorts, wide‑brim hat, sunscreen. Extra water.';
                if (t > 75) return '<strong>Warm:</strong> Light shirt, shorts/pants, sun sleeves optional.';
                if (windy) return '<strong>Windy:</strong> Add a wind shell.';
                return '<strong>Comfortable:</strong> Moisture‑wicking layers, supportive hiking footwear, cap.';
            }

            if (activity === 'mountainbike') {
                if (precipProb > 30) return '<strong>Muddy:</strong> Waterproof/light shell, glasses with clear lenses, grippy gloves. Consider fenders.';
                if (t < 45) return '<strong>Cold ride:</strong> Thermal base, long‑sleeve jersey, windproof jacket, full‑finger gloves.';
                if (t > 90) return '<strong>Hot ride:</strong> Lightweight jersey and shorts, breathable pads, sunscreen.';
                if (windy) return '<strong>Breezy:</strong> Light wind shell over jersey.';
                return '<strong>Standard:</strong> Jersey and shorts, gloves, knee/arm protection as preferred, eyewear.';
            }

            if (activity === 'climbing') {
                if (precipProb > 30) return '<strong>Wet rock:</strong> Avoid if raining. If approaching showers, bring light rain shell and grippy approach shoes.';
                if (t < 45) return '<strong>Cold:</strong> Base + fleece/puffy, beanie, belay parka.';
                if (t > 90) return '<strong>Hot:</strong> Light long‑sleeve for sun, shorts, tape/sunscreen, plenty of water.';
                if (windy) return '<strong>Windy:</strong> Wind shell for belays.';
                return '<strong>Comfortable:</strong> Breathable layers, chalk, protective sun hat; adjust for crag shade/sun.';
            }

            if (activity === 'swimming') {
                const waterC = appState?.waterData?.temperatureC;
                if (typeof waterC === 'number') {
                    if (waterC < 16) return '<strong>Cold water:</strong> Full wetsuit (3/2–4/3), cap, optional booties.';
                    if (waterC < 20) return '<strong>Cool water:</strong> Spring suit or sleeveless wetsuit; bright swim cap.';
                }
                if (t < 65) return '<strong>Cool air:</strong> Warm layers pre/post swim, parka/towel robe.';
                if (t > 90) return '<strong>Hot:</strong> Light coverup, sunscreen, UV cap; hydrate well.';
                return '<strong>Standard:</strong> Suit, goggles, bright cap for visibility.';
            }

            if (activity === 'scubadive') {
                const waterC = appState?.waterData?.temperatureC;
                if (typeof waterC === 'number') {
                    if (waterC < 10) return '<strong>Cold dive:</strong> Dry suit or thick wetsuit (7mm) with hood, gloves, booties.';
                    if (waterC < 18) return '<strong>Cool dive:</strong> 5–7mm wetsuit with hood, gloves recommended.';
                    return '<strong>Temperate dive:</strong> 3–5mm wetsuit, hood optional.';
                }
                return '<strong>General:</strong> Choose exposure protection based on local water temperature; bring SMB and lights if required.';
            }

            return getClothingRecommendation(weatherData, settings);
        }

        function getEquipmentRecommendationByActivity(weatherData) {
            const activity = getSelectedActivityKey();
            if (activity === 'golfing') return '';
            let extra = '';
            if (activity === 'running') extra = ' Also wear a reflective vest or lights for visibility.';
            if (activity === 'hiking') extra = ' Consider trekking poles and proper footwear.';
            if (activity === 'swimming') extra = ' Bring goggles and a swim cap.';
            if (activity === 'climbing') extra = ' Use helmet and appropriate safety gear.';
            return `${getLightRecommendation(weatherData)}${extra}`;
        }

        function groupConsecutivePeriods(hourlyAnalysis) {
            if (hourlyAnalysis.length === 0) return [];

            const settings = getCurrentSettings();
            const minDuration = settings.duration || 1;

            const periods = [];
            let currentPeriod = {
                start: hourlyAnalysis[0].time,
                end: hourlyAnalysis[0].time,
                isIdeal: hourlyAnalysis[0].isIdeal,
                reason: hourlyAnalysis[0].reason
            };

            for (let i = 1; i < hourlyAnalysis.length; i++) {
                const current = hourlyAnalysis[i];
                const prev = hourlyAnalysis[i-1];
                
                // Group consecutive hours with the same condition
                if (current.isIdeal === prev.isIdeal && current.reason === prev.reason) {
                    currentPeriod.end = current.time;
                } else {
                    // Add all periods, regardless of duration
                    periods.push(currentPeriod);
                    currentPeriod = {
                        start: current.time,
                        end: current.time,
                        isIdeal: current.isIdeal,
                        reason: current.reason
                    };
                }
            }
            
            // Add the last period
            periods.push(currentPeriod);

            // Return all periods without filtering to ensure complete coverage
            return periods;
        }

        function buildSoilConditionsHTML(weatherData) {
            if (!weatherData.hourly.soil_moisture_0_1cm) return '';

            function getSoilStatus(moisture) {
                if (moisture < 0.2) return {
                    text: 'Dusty/Hard',
                    class: 'soil-status-dry'
                };
                if (moisture > 0.4) return {
                    text: 'Muddy',
                    class: 'soil-status-wet'
                };
                return {
                    text: 'Prime',
                    class: 'soil-status-good'
                };
            }

            // Get data for 5 days (120 hours)
            const daysData = [];
            for (let day = 0; day < 5; day++) {
                const startHour = day * 24;
                const soilMoisture1 = weatherData.hourly.soil_moisture_0_1cm[startHour] || weatherData.hourly.soil_moisture_0_1cm[0];
                const soilMoisture2 = weatherData.hourly.soil_moisture_1_3cm[startHour] || weatherData.hourly.soil_moisture_1_3cm[0];
                const soilMoisture3 = weatherData.hourly.soil_moisture_3_9cm[startHour] || weatherData.hourly.soil_moisture_3_9cm[0];
                const precipProb = weatherData.hourly.precipitation_probability[startHour] || weatherData.hourly.precipitation_probability[0];
                
                // Get day name
                const dayDate = new Date(weatherData.hourly.time[startHour] || Date.now());
                const dayName = dayDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
                
                daysData.push({
                    dayName,
                    soilMoisture1,
                    soilMoisture2,
                    soilMoisture3,
                    precipProb
                });
            }

            let soilHTML = `
                <div class="soil-conditions" style="margin-top: 5px; padding: 10px; background: #f8f9fa; border-radius: 6px;">
                    <div style="font-size: 0.95rem; color: #333; margin-bottom: 8px; font-weight: 600;">🌱 Trail Conditions</div>
                    <div class="soil-days-row" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; align-items: stretch;">
            `;

            daysData.forEach((dayData, index) => {
                const isToday = index === 0;
                
                soilHTML += `
                    <div class="soil-day" data-soil-day="${index}" style="padding: 10px; background: white; border-radius: 6px; border: 1px solid #e0e0e0;">
                        <div style="font-size: 0.95rem; font-weight: 600; color: #333; margin-bottom: 8px; text-align: center;">
                            ${dayData.dayName}${isToday ? ' (Today)' : ''}
                        </div>
                        <div style="display: grid; grid-template-columns: 1fr; gap: 6px; font-size: 0.85rem;">
                            <div style="display: flex; justify-content: space-between; padding: 6px; background: #f8f9fa; border-radius: 4px;">
                                <span>Surface:</span>
                                <span class="${getSoilStatus(dayData.soilMoisture1).class}" style="font-weight: 600;">${getSoilStatus(dayData.soilMoisture1).text}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; padding: 6px; background: #f8f9fa; border-radius: 4px;">
                                <span>Shallow:</span>
                                <span class="${getSoilStatus(dayData.soilMoisture2).class}" style="font-weight: 600;">${getSoilStatus(dayData.soilMoisture2).text}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; padding: 6px; background: #f8f9fa; border-radius: 4px;">
                                <span>Deep:</span>
                                <span class="${getSoilStatus(dayData.soilMoisture3).class}" style="font-weight: 600;">${getSoilStatus(dayData.soilMoisture3).text}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; padding: 6px; background: #f8f9fa; border-radius: 4px;">
                                <span>Rain Chance:</span>
                                <span style="color: ${dayData.precipProb > 30 ? '#e74c3c' : dayData.precipProb > 10 ? '#f39c12' : '#27ae60'}; font-weight: 600;">${dayData.precipProb}%</span>
                            </div>
                        </div>
                    </div>
                `;
            });

            soilHTML += `</div></div>`;

            return soilHTML;
        }



        // ===== INITIALIZATION =====
        function initializeApp() {
            if (appState.initialized) return;

            try {
                cacheElements();
                initFirebase();
                initializeSettings();
                // Bind listeners once initially; they will be re-bound after includes load too
                try { setupEventListeners(); } catch (e) { console.warn('setupEventListeners initial bind failed (will retry after includes):', e); }
                setupPreferenceSaving();
                initializeGoogleSignIn();
                
                // Check clear button visibility after initialization
                setTimeout(() => {
                    const cityInput = safeGetElement('cityInput');
                    const clearBtn = safeGetElement('clearBtn');
                    if (cityInput && clearBtn) {
                        const hasValue = cityInput.value.trim().length > 0;
                        clearBtn.style.display = hasValue ? 'flex' : 'none';
                        console.log('Initial clear button check:', hasValue ? 'should be visible' : 'should be hidden');
                    }
                }, 500);
                
                appState.initialized = true;
                console.log('App initialized successfully');
            } catch (error) {
                console.error('Failed to initialize app:', error);
                showError('Application failed to initialize properly');
            }
        }

        // ===== FIREBASE =====
        function initFirebase(){
            try {
                if (!window.firebase || appState.db) return;
                const cfg = CONFIG.FIREBASE;
                if (!cfg || !cfg.apiKey || cfg.apiKey.startsWith('REPLACE')) return;
                const app = firebase.initializeApp(cfg);
                // Ensure Firebase Auth uses the Google ID token when available
                appState.auth = firebase.auth(app);
                try { appState.auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL); } catch(_) {}
                // Observe auth state so we know when request.auth will be non-null for rules
                appState.auth.onAuthStateChanged((fbUser) => {
                    if (fbUser) {
                        appState.firebaseUser = fbUser;
                        // Prefer Firebase UID for writes
                        if (appState.currentUser) appState.currentUser.uid = fbUser.uid;
                        console.log('Firebase Auth user:', fbUser.uid);
                    } else {
                        console.log('Firebase Auth signed out');
                    }
                });
                appState.db = firebase.firestore(app);
                console.log('Firebase initialized');
                // Try to load prefs if signed in already
                tryLoadCloudPreferences();
            } catch (e) {
                console.warn('Firebase init skipped:', e);
            }
        }

        async function saveCloudPreferences(prefs){
            try {
                if (!appState.db) return;
                const uid = (appState?.auth?.currentUser?.uid) || (appState.currentUser && appState.currentUser.uid);
                if (!uid) throw new Error('No Firebase Auth user');
                await appState.db.collection('users').doc(uid).collection('meta').doc('preferences').set(prefs, { merge: true });
                console.log('Saved cloud preferences');
            } catch (e) { console.warn('Save cloud prefs failed:', e); }
        }

        async function tryLoadCloudPreferences(){
            try {
                if (!appState.db) return;
                const uid = (appState?.auth?.currentUser?.uid) || (appState.currentUser && appState.currentUser.uid);
                if (!uid) return; // not signed in to Firebase yet
                const snap = await appState.db.collection('users').doc(uid).collection('meta').doc('preferences').get();
                if (snap.exists) {
                    const prefs = snap.data() || {};
                    if (prefs.theme) localStorage.setItem('themeOverride', prefs.theme);
                    if (prefs.units) localStorage.setItem('units', prefs.units);
                    if (prefs.defaultLocation) {
                        localStorage.setItem('defaultLocation', prefs.defaultLocation);
                        appState.pendingDefaultLocation = prefs.defaultLocation;
                        attemptDefaultLocationFetch();
                    }
                    applyTheme();
                    // Apply extended preferences (sliders, activity, trend mode, visibility)
                    applyExtendedPreferences(prefs);
                }
            } catch (e) { console.warn('Load cloud prefs failed:', e); }
        }

        function attemptDefaultLocationFetch(attempt = 0){
            try {
                const def = appState.pendingDefaultLocation || localStorage.getItem('defaultLocation');
                if (!def) return;
                const input = document.getElementById('cityInput');
                if (!input) {
                    if (attempt < 20) setTimeout(() => attemptDefaultLocationFetch(attempt + 1), 200);
                    return;
                }
                if (!input.value.trim()) input.value = def;
                // Trigger fetch once
                setTimeout(() => { try { getWeather(); } catch(_) {} }, 50);
                appState.pendingDefaultLocation = null;
            } catch(_) {}
        }

        function applyExtendedPreferences(prefs, attempt = 0){
            try {
                // Attempt to set slider values if elements are present
                const tempMinEl = document.getElementById('tempMin');
                const tempMaxEl = document.getElementById('tempMax');
                const windEl = document.getElementById('windSlider');
                const precipEl = document.getElementById('precipSlider');
                const durationEl = document.getElementById('durationSlider');

                if (prefs.tempMin != null && tempMinEl) tempMinEl.value = prefs.tempMin;
                if (prefs.tempMax != null && tempMaxEl) tempMaxEl.value = prefs.tempMax;
                if (prefs.windMax != null && windEl) windEl.value = prefs.windMax;
                if (prefs.precip != null && precipEl) precipEl.value = prefs.precip;
                if (prefs.duration != null && durationEl) durationEl.value = prefs.duration;

                if (tempMinEl && tempMaxEl) updateTemperatureRange();
                if (windEl) updateWind();
                if (precipEl) updatePrecipitation();
                if (durationEl) updateDuration();

                // Activity selection
                if (prefs.activity) {
                    const card = document.querySelector(`.activity-card[data-activity="${prefs.activity}"]`);
                    if (card) {
                        document.querySelectorAll('.activity-card').forEach(c=>c.setAttribute('aria-checked','false'));
                        card.setAttribute('aria-checked','true');
                        try { updateActivitySpecificSettings(prefs.activity); } catch(_) {}
                    }
                }

                // Sliders visibility
                if (typeof prefs.slidersHidden === 'boolean') {
                    appState.slidersHidden = prefs.slidersHidden;
                    try {
                        const slidersPanel = document.querySelector('.weather-conditions');
                        const specificPanel = document.getElementById('activitySpecific');
                        const toggleBtn = document.getElementById('toggleSlidersBtn');
                        if (slidersPanel) slidersPanel.style.display = prefs.slidersHidden ? 'none' : 'block';
                        if (specificPanel) specificPanel.style.display = prefs.slidersHidden ? 'none' : 'block';
                        if (toggleBtn) toggleBtn.textContent = prefs.slidersHidden ? 'Show Sliders' : 'Hide Sliders';
                    } catch(_) {}
                }

                // Hourly trend mode
                if (prefs.hourlyTrendMode && typeof window.setHourlyTrendMode === 'function') {
                    try { window.setHourlyTrendMode(prefs.hourlyTrendMode); } catch(_) {}
                }

                // Save locally as a single blob for offline boot
                try { localStorage.setItem('prefs', JSON.stringify(prefs)); } catch(_) {}
            } catch (e) {
                if (attempt < 5) {
                    // Retry shortly if DOM not ready yet
                    setTimeout(() => applyExtendedPreferences(prefs, attempt + 1), 200);
                }
            }
        }

        // ===== SIMPLE SIGN-IN MODAL (DEMO) =====
        window.showSignInModal = function(){
            const modal = document.getElementById('signInModal');
            if (modal) modal.style.display = 'block';
            document.body.classList.add('modal-open');
        };
        window.closeSignInModal = function(){
            const modal = document.getElementById('signInModal');
            if (modal) modal.style.display = 'none';
            document.body.classList.remove('modal-open');
        };
        // Google One Tap / Button callback
        window.onGoogleCredentialResponse = async function(response){
            try {
                // response.credential is a JWT; for production, send to your backend to verify
                const idToken = response.credential;
                // For demo, parse basic profile info from the token header.payload.signature
                const payload = JSON.parse(atob(idToken.split('.')[1] || 'e30='));
                const user = {
                    name: payload.name || payload.email || 'Google User',
                    avatar: payload.picture || '',
                    provider: 'google',
                    uid: payload.sub || null
                };
                appState.currentUser = user;
                // Sign-in to Firebase Auth with the Google ID token to satisfy Firestore rules
                try {
                    if (appState.auth) {
                        const credential = firebase.auth.GoogleAuthProvider.credential(response.credential);
                        await appState.auth.signInWithCredential(credential);
                    }
                } catch(_) {}
                renderUserState();
                closeSignInModal();
                // Load cloud prefs for this user
                tryLoadCloudPreferences();
            } catch (e) {
                console.warn('Google sign-in parse failed (demo mode):', e);
                appState.currentUser = { name: 'Google User', avatar: '', provider: 'google' };
                renderUserState();
                closeSignInModal();
            }
        };

        // Fallback Firebase Auth popup (uses provider directly)
        window.firebaseAuthPopup = async function(){
            try {
                if (!appState.auth) return alert('Firebase not initialized');
                const provider = new firebase.auth.GoogleAuthProvider();
                const result = await appState.auth.signInWithPopup(provider);
                const fbUser = result.user;
                appState.currentUser = {
                    name: fbUser.displayName || 'Google User',
                    avatar: fbUser.photoURL || '',
                    provider: 'google',
                    uid: fbUser.uid
                };
                renderUserState();
                closeSignInModal();
                tryLoadCloudPreferences();
            } catch (e) {
                console.error('Firebase popup sign-in failed:', e);
                alert('Firebase sign-in failed: ' + (e && e.message ? e.message : e));
            }
        };
        window.signOut = function(){
            appState.currentUser = null;
            renderUserState();
        };
        function renderUserState(){
            const user = appState.currentUser;
            const container = document.getElementById('signInContainer');
            const info = document.getElementById('userInfo');
            const nameEl = document.getElementById('userName');
            const avatarEl = document.getElementById('userAvatar');
            const btn = document.getElementById('customSignInBtn');
            const prefItem = document.getElementById('prefItem');
            if (user) {
                // Hide the sign-in button, show the user chip only
                if (container) container.classList.add('hide');
                if (info) info.classList.add('show');
                if (nameEl) nameEl.textContent = user.name || 'You';
                if (avatarEl && user.avatar) avatarEl.src = user.avatar;
                if (prefItem) prefItem.style.display = 'block';
            } else {
                if (container) container.classList.remove('hide');
                if (btn) { btn.innerHTML = '👤'; btn.title = 'Sign In'; }
                if (info) info.classList.remove('show');
                if (nameEl) nameEl.textContent = '';
                if (avatarEl) avatarEl.removeAttribute('src');
                if (prefItem) prefItem.style.display = 'none';
            }
        }

        // Preferences modal helpers
        window.openPreferencesModal = function(){
            const modal = document.getElementById('preferencesModal');
            if (!modal) return;
            // initialize radio from stored override
            const override = localStorage.getItem('themeOverride') || 'auto';
            modal.querySelectorAll('input[name="prefTheme"]').forEach(r => {
                r.checked = (r.value === override);
            });
            const unitPref = localStorage.getItem('units') || 'imperial';
            modal.querySelectorAll('input[name="prefUnits"]').forEach(r => {
                r.checked = (r.value === unitPref);
            });
            const defaultLoc = (appState.currentUser && localStorage.getItem('defaultLocation')) || localStorage.getItem('defaultLocation') || '';
            const locInput = modal.querySelector('#prefDefaultLocation');
            if (locInput) locInput.value = defaultLoc;
            modal.style.display = 'block';
            document.body.classList.add('modal-open');
        };
        window.closePreferencesModal = function(){
            const modal = document.getElementById('preferencesModal');
            if (modal) modal.style.display = 'none';
            document.body.classList.remove('modal-open');
        };
        window.savePreferences = function(){
            try {
                const modal = document.getElementById('preferencesModal');
                const sel = modal.querySelector('input[name="prefTheme"]:checked');
                const value = sel ? sel.value : 'auto';
                setThemeOverride(value);
                const unitSel = modal.querySelector('input[name=\"prefUnits\"]:checked');
                const units = unitSel ? unitSel.value : 'imperial';
                localStorage.setItem('units', units);
                const locInput = modal.querySelector('#prefDefaultLocation');
                if (locInput && locInput.value.trim()) {
                    localStorage.setItem('defaultLocation', locInput.value.trim());
                }
                // Gather extended current UI settings
                const prefs = {
                    theme: value,
                    units,
                    defaultLocation: (locInput && locInput.value.trim()) || ''
                };
                const tMinEl = document.getElementById('tempMin');
                const tMaxEl = document.getElementById('tempMax');
                const wEl = document.getElementById('windSlider');
                const pEl = document.getElementById('precipSlider');
                const dEl = document.getElementById('durationSlider');
                if (tMinEl) prefs.tempMin = parseInt(tMinEl.value);
                if (tMaxEl) prefs.tempMax = parseInt(tMaxEl.value);
                if (wEl) prefs.windMax = parseInt(wEl.value);
                if (pEl) prefs.precip = parseInt(pEl.value);
                if (dEl) prefs.duration = parseInt(dEl.value);
                const selectedActivity = document.querySelector('.activity-card[aria-checked="true"]');
                if (selectedActivity) prefs.activity = selectedActivity.getAttribute('data-activity');
                prefs.slidersHidden = !!appState.slidersHidden;
                if (typeof window.getHourlyTrendMode === 'function') {
                    try { prefs.hourlyTrendMode = window.getHourlyTrendMode(); } catch(_) {}
                }
                // Cloud save with extended fields
                saveCloudPreferences(prefs);
            } catch(_) {}
            closePreferencesModal();
            // Re-fetch if city present to apply unit changes immediately
            try {
                const cityInput = safeGetElement('cityInput');
                if (cityInput && cityInput.value.trim()) {
                    getWeather();
                }
            } catch(_) {}
        };

        // Convenience populators
        window.prefUseCurrentCity = function(){
            try {
                const current = (document.getElementById('currentCity')?.textContent || '').trim();
                const input = document.getElementById('prefDefaultLocation');
                if (current && input) input.value = current;
            } catch(_) {}
        };
        window.prefUseSearchText = function(){
            try {
                const search = (document.getElementById('cityInput')?.value || '').trim();
                const input = document.getElementById('prefDefaultLocation');
                if (search && input) input.value = search;
            } catch(_) {}
        };

        // On load, if user has a defaultLocation saved and no current search, use it
        window.addEventListener('load', () => {
            try {
                const def = localStorage.getItem('defaultLocation');
                const input = document.getElementById('cityInput');
                if (def && input && !input.value.trim()) {
                    input.value = def;
                    // Auto-fetch weather for default location
                    setTimeout(() => { try { getWeather(); } catch(_) {} }, 100);
                }
            } catch(_) {}
        });

        // ===== EVENT LISTENERS =====
        window.addEventListener('load', initializeApp);
        document.addEventListener('DOMContentLoaded', initializeApp);
        // Render Google button on load (global modal lives in index.html)
        window.addEventListener('load', () => setTimeout(renderGoogleButtonIfAvailable, 300));
        // When HTML partials finish loading, (re)bind listeners that depend on included DOM
        document.addEventListener('includes:loaded', function onIncludesLoaded() {
            try {
                // Re-cache elements that were injected via includes
                cacheElements();
                // Re-bind listeners that depend on included DOM
                setupEventListeners();
                // Reinitialize settings so activity selector and sliders work
                initializeSettings();
                // Render Google Sign-In button when header is injected
                setTimeout(renderGoogleButtonIfAvailable, 100);
            } catch (error) {
                console.error('Failed to initialize after includes loaded:', error);
            }
        });

        // Close hamburger dropdown when clicking outside
        document.addEventListener('click', (event) => {
            const hamburgerContainer = document.querySelector('.hamburger-container');
            const dropdown = safeGetElement('hamburgerDropdown');
            const hamburgerMenu = safeGetElement('hamburgerMenu');
            
            if (dropdown && hamburgerMenu && !hamburgerContainer?.contains(event.target)) {
                dropdown.classList.remove('show');
                hamburgerMenu.classList.remove('active');
            }
        });

        // Global error handler
        window.addEventListener('error', (event) => {
            console.error('Global error:', event.error);
            showError('An unexpected error occurred. Please refresh the page.');
        });

        function renderGoogleButtonIfAvailable(){
            try {
                const g = window.google && window.google.accounts && window.google.accounts.id;
                const container = document.getElementById('googleSignInButton');
                const onloadDiv = document.getElementById('g_id_onload');
                if (g && container && onloadDiv) {
                    const clientId = onloadDiv.getAttribute('data-client_id');
                    g.initialize({ client_id: clientId, callback: onGoogleCredentialResponse, ux_mode: 'popup' });
                    container.innerHTML = '';
                    g.renderButton(container, { theme: 'outline', size: 'large', type: 'standard', text: 'continue_with', shape: 'rect', logo_alignment: 'left' });
                }
            } catch (e) {
                console.warn('Google button render failed:', e);
            }
        }

        // ===== MOBILE DAY SWITCHING FUNCTION =====
        function showMobileDay(dayIndex) {
            // Update button states
            document.querySelectorAll('.day-btn').forEach((btn, index) => {
                if (index === dayIndex) {
                    btn.classList.add('active');
                } else {
                    btn.classList.remove('active');
                }
            });
            
            // Update timeline day visibility
            document.querySelectorAll('.timeline-day').forEach((day, index) => {
                if (index === dayIndex) {
                    day.classList.add('active');
                } else {
                    day.classList.remove('active');
                }
            });
            
            // Update soil/trail conditions day visibility
            document.querySelectorAll('.soil-day').forEach((day, index) => {
                if (index === dayIndex) {
                    day.style.display = 'block';
                } else {
                    day.style.display = 'none';
                }
            });
            
            // Show/hide current time marker - only show for "Today" (dayIndex 0)
            const currentTimeMarkers = document.querySelectorAll('.mobile-current-line, .timeline-current-line');
            currentTimeMarkers.forEach(marker => {
                if (dayIndex === 0) {
                    marker.style.display = 'block';
                } else {
                    marker.style.display = 'none';
                }
            });
        }

        // Initialize mobile timeline to show first day
        function initializeMobileTimeline() {
            // Wait a bit for the DOM to be updated
            setTimeout(() => {
                const firstDay = document.querySelector('.timeline-day[data-day="0"]');
                if (firstDay) {
                    firstDay.classList.add('active');
                }
            }, 100);
        }

        // ===== EXPOSED GLOBAL FUNCTIONS =====
        window.getWeather = getWeather;
        window.getCurrentLocation = getCurrentLocation;
        window.searchCity = searchCity;
        window.signOut = signOut;
        window.showMobileDay = showMobileDay;
        window.openGolfCourses = function(){
            try {
                const city = (document.getElementById('currentCity')?.textContent || '').trim();
                const q = city ? encodeURIComponent(`golf courses near ${city}`) : encodeURIComponent('golf courses near me');
                window.open(`https://www.google.com/maps/search/${q}`, '_blank');
            } catch (e) {
                window.open('https://www.google.com/maps/search/golf+courses+near+me', '_blank');
            }
        };
        window.openHikingSite = function(type){
            try {
                const city = (document.getElementById('currentCity')?.textContent || '').trim();
                let url = '';
                if (type === 'hikingproject') {
                    const q = city ? encodeURIComponent(`site:hikingproject.com trails near ${city}`) : encodeURIComponent('site:hikingproject.com trails near me');
                    url = `https://www.google.com/search?q=${q}`;
                } else if (type === 'gaia') {
                    const q = city ? encodeURIComponent(`site:gaiagps.com trails near ${city}`) : encodeURIComponent('site:gaiagps.com trails near me');
                    url = `https://www.google.com/search?q=${q}`;
                }
                if (url) window.open(url, '_blank');
            } catch (e) {}
        };
        window.openMTBSite = function(type){
            try {
                const city = (document.getElementById('currentCity')?.textContent || '').trim();
                let url = '';
                if (type === 'mtbproject') {
                    const q = city ? encodeURIComponent(`site:mtbproject.com trails near ${city}`) : encodeURIComponent('site:mtbproject.com trails near me');
                    url = `https://www.google.com/search?q=${q}`;
                } else if (type === 'trailforks') {
                    // Best-effort direct region URL: https://www.trailforks.com/region/<city>/
                    const baseCity = city ? city.split(',')[0].trim() : '';
                    const slug = (baseCity || 'near-me')
                        .toLowerCase()
                        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/^-+|-+$/g, '');
                    url = `https://www.trailforks.com/region/${slug}/`;
                }
                if (url) window.open(url, '_blank');
            } catch (e) {}
        };

        // (Removed testFirestoreWrite UI)
        window.openSwimOptions = function(type){
            try {
                const city = (document.getElementById('currentCity')?.textContent || '').trim();
                let query = 'outdoor swimming near me';
                if (type === 'open_water') query = 'open water swimming spots';
                else if (type === 'outdoor_pool') query = 'outdoor public pools';
                else if (type === 'beach') query = 'public beach swimming';
                const q = city ? encodeURIComponent(`${query} near ${city}`) : encodeURIComponent(`${query} near me`);
                // For now open Maps, but also prompt user to paste coordinates/name we can track
                const url = `https://www.google.com/maps/search/${q}`;
                window.open(url, '_blank');
                setTimeout(() => {
                    const name = prompt('Optional: Enter the selected body of water name');
                    const coords = prompt('Optional: Enter coordinates as "lat,lng"');
                    if (name) {
                        appState.selectedWaterLocation = { name };
                    }
                    if (coords && /-?\d+\.?\d*,\s*-?\d+\.?\d*/.test(coords)) {
                        const [lat, lng] = coords.split(',').map(s => parseFloat(s.trim()));
                        appState.selectedWaterLocation = { ...(appState.selectedWaterLocation||{}), latitude: lat, longitude: lng };
                        // In a real app we would call an external API for water temp/quality here
                        // For now stub water data
                        appState.waterData = { temperatureC: 18, quality: 'Good', advisory: null };
                        // Trigger re-render of timeline to include water info
                        if (appState.globalWeatherData) {
                            displayWeather(appState.globalWeatherData);
                        }
                    }
                }, 500);
            } catch (e) {
                window.open('https://www.google.com/maps/search/outdoor+swimming+near+me', '_blank');
            }
        };
        window.openScubaLink = function(type){
            try {
                const city = (document.getElementById('currentCity')?.textContent || '').trim();
                let q = '';
                if (type === 'tide') q = 'tide charts';
                else if (type === 'wind') q = 'marine wind and wave forecast';
                else if (type === 'shops') q = 'dive shop';
                const query = city ? encodeURIComponent(`${q} near ${city}`) : encodeURIComponent(`${q} near me`);
                window.open(`https://www.google.com/maps/search/${query}`, '_blank');
            } catch (e) {}
        };

        window.testClearButton = () => {
            const clearBtn = safeGetElement('clearBtn');
            const cityInput = safeGetElement('cityInput');
            console.log('Clear button element:', clearBtn);
            console.log('City input element:', cityInput);
            console.log('City input value:', cityInput?.value);
            if (clearBtn) {
                clearBtn.style.display = 'flex';
                clearBtn.style.visibility = 'visible';
                clearBtn.style.opacity = '1';
                clearBtn.style.zIndex = '1000';
                console.log('Forced clear button to visible');
                console.log('Clear button computed style:', window.getComputedStyle(clearBtn).display);
            }
        };

        function getWeatherInfo(code, isDay = true) {
            const icon = getWeatherIcon(code, isDay);
            const description = getWeatherDescription(code);
            return { icon, description };
        }
    

// Lightweight client-side HTML include loader
(function attachHtmlIncludesLoader(){
  if (typeof document === 'undefined') return;
  document.addEventListener('DOMContentLoaded', function onReady(){
    var includeElements = document.querySelectorAll('[data-include]');
    if (!includeElements || includeElements.length === 0) return;
    var includePromises = [];
    includeElements.forEach(function includeFile(placeholder){
      var filePath = placeholder.getAttribute('data-include');
      if (!filePath) return;
      // Bust cache so updates to partials are reflected immediately
      var sep = filePath.indexOf('?') !== -1 ? '&' : '?';
      var url = filePath + sep + 'v=' + Date.now();
      var p = fetch(url, { cache: 'no-cache' }).then(function(res){
        if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + res.statusText);
        return res.text();
      }).then(function(html){
        placeholder.outerHTML = html;
      }).catch(function(err){
        console.error('Include failed:', filePath, err);
      });
      includePromises.push(p);
    });
    Promise.all(includePromises).then(function(){
      try {
        document.dispatchEvent(new CustomEvent('includes:loaded'));
      } catch (e) {
        var evt = document.createEvent('Event');
        evt.initEvent('includes:loaded', true, true);
        document.dispatchEvent(evt);
      }
    }).catch(function(err){
      console.error('One or more includes failed to load', err);
      // Still notify so app can proceed with any available content
      try {
        document.dispatchEvent(new CustomEvent('includes:loaded'));
      } catch (e2) {
        var evt2 = document.createEvent('Event');
        evt2.initEvent('includes:loaded', true, true);
        document.dispatchEvent(evt2);
      }
    });
  });
})();
