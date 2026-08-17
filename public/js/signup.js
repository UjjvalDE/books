// public/js/signup.js

document.addEventListener('DOMContentLoaded', async () => {
    const countryCodeSelect = document.getElementById('country_code');
    const cityInput = document.getElementById('city');
    const streetInput = document.getElementById('street');
    const streetNumberInput = document.getElementById('streetNumber');
    const citySuggestions = document.getElementById('citySuggestions');
    const streetSuggestions = document.getElementById('streetSuggestions');
    const countryInput = document.getElementById('country');
    const postcodeInput = document.getElementById('postcode');
    const signupForm = document.getElementById('signupForm');
    const submitButton = document.querySelector('.btn-submit');
    const errorDiv = document.getElementById('signupError');
    const emailInput = document.getElementById('email');
    const phoneInput = document.getElementById('number');
    const emailError = document.getElementById('emailError');
    const phoneError = document.getElementById('phoneError');
    
    // Use the API key from the global variable
    const VERIFY_EMAIL_API_KEY = 'live_272f0f0a38c67609e99c';

    // Check if the API key is available
    if (!VERIFY_EMAIL_API_KEY) {
        console.error('Verify-Email API key is not defined.');
        showError('Email validation is currently unavailable. Please try again later.', emailError);
        return;
    }

    // Disable autofill for address fields
    [cityInput, streetInput, streetNumberInput, postcodeInput].forEach(input => {
        input.setAttribute('autocomplete', 'off');
    });

    // Debounce function for API calls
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

    // Search places function
    async function searchPlaces(query, type) {
        try {
            const params = new URLSearchParams({
                format: 'json',
                addressdetails: 1,
                limit: 5,
                q: query
            });

            if (type === 'city') {
                params.append('featuretype', 'city');
            }

            const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`);
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error searching places:', error);
            return [];
        }
    }

    // Update suggestions list
    function updateSuggestions(suggestions, data) {
        suggestions.innerHTML = '';
        suggestions.style.display = data.length > 0 ? 'block' : 'none';

        data.forEach(place => {
            const div = document.createElement('div');
            div.className = 'suggestion-item';

            let displayText = '';
            if (suggestions === citySuggestions) {
                const city = place.address?.city || place.address?.town || place.address?.village || place.name;
                const state = place.address?.state || '';
                const country = place.address?.country || '';
                displayText = [city, state, country].filter(Boolean).join(', ');
            } else {
                displayText = place.display_name;
            }

            div.textContent = displayText;

            div.addEventListener('click', () => {
                if (suggestions === citySuggestions) {
                    const city = place.address?.city || place.address?.town || place.address?.village || place.name;
                    cityInput.value = city;
                    countryInput.value = place.address?.country || '';
                } else {
                    streetInput.value = place.address?.road || place.display_name.split(',')[0];
                    streetNumberInput.value = place.address?.house_number || '';
                    postcodeInput.value = place.address?.postcode || '';
                }
                suggestions.style.display = 'none';
            });
            suggestions.appendChild(div);
        });
    }

    // Event listeners for city and street search
    cityInput.addEventListener('input', debounce(async (e) => {
        const query = e.target.value;
        if (query.length >= 2) {
            const data = await searchPlaces(query, 'city');
            updateSuggestions(citySuggestions, data);
        } else {
            citySuggestions.style.display = 'none';
        }
    }, 300));

    streetInput.addEventListener('input', debounce(async (e) => {
        const query = e.target.value;
        if (query.length >= 2) {
            const cityName = cityInput.value;
            const searchQuery = cityName ? `${query}, ${cityName}` : query;
            const data = await searchPlaces(searchQuery, 'street');
            updateSuggestions(streetSuggestions, data);
        } else {
            streetSuggestions.style.display = 'none';
        }
    }, 300));

    // Close suggestions on click outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-container')) {
            citySuggestions.style.display = 'none';
            streetSuggestions.style.display = 'none';
        }
    });

    // Book categories with icons
    const bookCategories = [
        { value: 'Fiction', icon: 'fa-book-open', color: '#4CAF50' },
        { value: 'Mystery', icon: 'fa-magnifying-glass', color: '#9C27B0' },
        { value: 'Sci-Fi', icon: 'fa-rocket', color: '#2196F3' },
        { value: 'Fantasy', icon: 'fa-dragon', color: '#673AB7' },
        { value: 'Non-Fiction', icon: 'fa-graduation-cap', color: '#795548' },
        { value: 'Biography', icon: 'fa-user', color: '#FF9800' },
        { value: 'Romance', icon: 'fa-heart', color: '#E91E63' },
        { value: 'Thriller', icon: 'fa-mask', color: '#F44336' },
        { value: 'Horror', icon: 'fa-ghost', color: '#607D8B' },
        { value: 'Poetry', icon: 'fa-feather', color: '#9E9E9E' },
        { value: 'History', icon: 'fa-landmark', color: '#795548' },
        { value: 'Science', icon: 'fa-flask', color: '#00BCD4' }
    ];

    // Create book categories UI
    const interestedBooksDiv = document.getElementById('interestedBooks');
    if (interestedBooksDiv) {
        interestedBooksDiv.innerHTML = `
            <div class="book-categories-grid">
                ${bookCategories.map(category => `
                    <div class="book-category-item">
                        <input type="checkbox" 
                               id="category-${category.value}" 
                               name="interestedBooks" 
                               value="${category.value}"
                               class="category-checkbox">
                        <label for="category-${category.value}" class="category-label" style="--category-color: ${category.color}">
                            <i class="fas ${category.icon}"></i>
                            <span>${category.value}</span>
                        </label>
                    </div>
                `).join('')}
            </div>
        `;

        // Add styles for book categories
        const style = document.createElement('style');
        style.textContent = `
            .book-categories-grid {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
                gap: 1rem;
                margin-top: 1rem;
            }

            .book-category-item {
                position: relative;
            }

            .category-checkbox {
                position: absolute;
                opacity: 0;
                cursor: pointer;
            }

            .category-label {
                display: flex;
                align-items: center;
                gap: 0.75rem;
                padding: 1rem;
                border-radius: 8px;
                background: white;
                cursor: pointer;
                transition: all 0.3s ease;
                border: 1px solid #e0e0e0;
                font-size: 1rem;
                height: 100%;
                min-height: 60px;
            }

            .category-label i {
                color: var(--category-color);
                font-size: 1.25rem;
                transition: all 0.3s ease;
                min-width: 24px;
                text-align: center;
            }

            .category-label span {
                color: #2c3e50;
                font-weight: 500;
                flex: 1;
            }

            .category-checkbox:checked + .category-label {
                background: var(--category-color);
                border-color: var(--category-color);
                transform: translateY(-2px);
                box-shadow: 0 4px 12px rgba(0,0,0,0.1);
            }

            .category-checkbox:checked + .category-label i,
            .category-checkbox:checked + .category-label span {
                color: white;
            }

            .category-checkbox:checked + .category-label i {
                transform: scale(1.2);
            }

            .category-label:hover {
                border-color: var(--category-color);
                transform: translateY(-2px);
                box-shadow: 0 4px 12px rgba(0,0,0,0.05);
            }

            @media (max-width: 1200px) {
                .book-categories-grid {
                    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
                }
            }

            @media (max-width: 768px) {
                .book-categories-grid {
                    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
                    gap: 0.75rem;
                }

                .category-label {
                    padding: 0.75rem;
                    min-height: 50px;
                    font-size: 0.9rem;
                }

                .category-label i {
                    font-size: 1.1rem;
                }
            }
        `;
        document.head.appendChild(style);
    }

    // Phone number input formatting (allow only numbers)
    phoneInput.addEventListener('input', function () {
        this.value = this.value.replace(/[^0-9]/g, '');
    });

    // Form submission handler with validation
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Show loading state
        submitButton.disabled = true;
        const buttonLoader = document.querySelector('.button-loader');
        if (buttonLoader) buttonLoader.style.display = 'block';

        // Get form values
        const email = emailInput.value;
        const countryCode = countryCodeSelect.value;
        const phoneNumber = phoneInput.value;
        const fullPhoneNumber = `${countryCode}${phoneNumber}`;

        // Basic client-side validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            showError('Please enter a valid email address.', emailError);
            submitButton.disabled = false;
            if (buttonLoader) buttonLoader.style.display = 'none';
            return;
        } else {
            emailError.style.display = 'none';
        }

        if (!countryCode) {
            showError('Please select a country code.', phoneError);
            submitButton.disabled = false;
            if (buttonLoader) buttonLoader.style.display = 'none';
            return;
        }

        if (!phoneNumber) {
            showError('Please enter a phone number.', phoneError);
            submitButton.disabled = false;
            if (buttonLoader) buttonLoader.style.display = 'none';
            return;
        }

        // Basic phone number length check (to reduce unnecessary server calls)
        if (phoneNumber.length < 5 || phoneNumber.length > 15) {
            showError('Phone number must be between 5 and 15 digits.', phoneError);
            submitButton.disabled = false;
            if (buttonLoader) buttonLoader.style.display = 'none';
            return;
        } else {
            phoneError.style.display = 'none';
        }



        // Validate required fields
        const requiredFields = {
            name: document.getElementById('name').value,
            email: email,
            password: document.getElementById('password').value,
            country_code: countryCode,
            number: phoneNumber,
            address: streetInput.value ? `${streetInput.value} ${streetNumberInput.value}, ${cityInput.value}, ${countryInput.value}` : '',
            postcode: postcodeInput.value,
            interestedBooks: Array.from(document.querySelectorAll('input[name="interestedBooks"]:checked'))
                .map(cb => cb.value)
        };

        // Check for missing fields (excluding interestedBooks)
        const missingFields = Object.entries(requiredFields)
            .filter(([key, value]) => key !== 'interestedBooks' && (!value || (Array.isArray(value) && value.length === 0)))
            .map(([key]) => key);

        if (missingFields.length > 0) {
            showError(`Please fill in all required fields: ${missingFields.join(', ')}`, errorDiv);
            submitButton.disabled = false;
            if (buttonLoader) buttonLoader.style.display = 'none';
            return;
        }

        try {
            const response = await fetch('/api/signup', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requiredFields)
            });

            const data = await response.json();

            if (data.ReturnCode === 200) {
                // Show success modal
                const emailModal = new bootstrap.Modal(document.getElementById('emailCall'));
                emailModal.show();
                // Redirect to login after 3 seconds
                setTimeout(() => {
                    window.location.href = '/login';
                }, 3000);
            } else {
                showError(data.ReturnMsg || 'Signup failed. Please try again.', errorDiv);
            }
        } catch (error) {
            console.error('Signup error:', error);
            showError('An error occurred during signup. Please try again.', errorDiv);
        } finally {
            submitButton.disabled = false;
            if (buttonLoader) buttonLoader.style.display = 'none';
        }
    });

    // Error message display function
    function showError(message, targetDiv = errorDiv) {
        targetDiv.textContent = message;
        targetDiv.style.display = 'block';
    }

  
    function fetchCountryCodes() {
        try {
            console.log("Loading countries...", countries);
            // Clear dropdown
            countryCodeSelect.innerHTML =
                '<option value="">Select Code</option>';
    
            // Sort countries alphabetically
            countries.sort((a, b) =>
                a.name.localeCompare(b.name)
            );
    
            countries.forEach(country => {
                const option = document.createElement("option");
    
                option.value = country.code;
                option.textContent = `${country.code} (${country.name})`;
    
                // Set Germany as default
                if (country.name === "Germany") {
                    option.selected = true;
                }
    
                countryCodeSelect.appendChild(option);
            });
    
            // Hide error message
            if (errorDiv) {
                errorDiv.style.display = "none";
            }
    
        } catch (error) {
            console.error("Error loading country codes:", error);
    
            countryCodeSelect.innerHTML =
                '<option value="">Unable to load country codes</option>';
    
            if (errorDiv) {
                errorDiv.textContent =
                    "Error loading country data. Please try again later.";
                errorDiv.style.display = "block";
            }
        }
    }
    
        fetchCountryCodes();
   
    
});