// public/js/add-book.js
// Preview cover image when URL is manually entered
document.getElementById('coverImage').addEventListener('input', (e) => {
  const coverImageUrl = e.target.value.trim();
  const coverPreview = document.getElementById('coverPreview');
  const previewImg = coverPreview.querySelector('img');

  if (coverImageUrl) {
    previewImg.src = coverImageUrl;
    previewImg.onload = function () {
      coverPreview.style.display = 'block';
    };
    previewImg.onerror = function () {
      coverPreview.style.display = 'none';
    };
  } else {
    coverPreview.style.display = 'none';
    previewImg.src = ''; // Clear the src to prevent invalid requests
  }
});

document.getElementById('addBookForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const bookName = document.getElementById('bookName').value;
  const coverImage = document.getElementById('coverImage').value;
  const description = document.getElementById('description').value;
  const bookType = document.getElementById('bookType').value;
  const price = document.getElementById('price').value;
  const errorDiv = document.getElementById('addBookError');
  const successDiv = document.getElementById('addBookSuccess');
  const coverPreview = document.getElementById('coverPreview');

  const token = localStorage.getItem('token');

  if (!token) {
    errorDiv.textContent = 'You must be logged in to add a book.';
    errorDiv.style.display = 'block';
    return;
  }

  try {
    const response = await fetch('/api/add-book', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        bookName,
        coverImage,
        description,
        bookType,
        price: price || 0
      })
    });

    const data = await response.json();

    if (response.ok) {
      successDiv.style.display = 'block';
      errorDiv.style.display = 'none';
      document.getElementById('addBookForm').reset();
      coverPreview.style.display = 'none';
      setTimeout(() => {
        window.location.href = '/myBook';
      }, 1000);
    } else {
      errorDiv.textContent = data.ReturnMsg || 'Failed to add book.';
      errorDiv.style.display = 'block';
    }
  } catch (err) {
    errorDiv.textContent = 'Error adding book.';
    errorDiv.style.display = 'block';
    console.error('Add book error:', err);
  }
});
async function generatePrice(title, authors = [], firstPublishYear = null,price) {
  console.log(title,authors,firstPublishYear,price);
  
  try {
    const listPrice = data.items?.[0]?.saleInfo?.listPrice?.amount;
    const isOlderBook = Number.isInteger(firstPublishYear) && firstPublishYear < new Date().getFullYear();

    if (price){
     return price * 0.85;
    }else if (typeof listPrice === 'number' && listPrice > 0) {
      const discount = isOlderBook ? ((Math.random() * (0.15 - 0.20) + 0.20).toFixed(2)) : 0;
      return Number((listPrice * (1 - discount)).toFixed(2));
    } 
  } catch (err) {
    console.warn(`Price lookup failed for "${title}": ${err.message}`);
  }

  return ((Math.random() * (15 - 5) + 5).toFixed(2));
}
async function autofill() {
  // 🔑 PASTE YOUR GOOGLE API KEY HERE
  const API_KEY = 'AIzaSyBiIyiVxMkWWgK9q_qxy48gYO_pll6ECV4';

  // 1. Cache DOM elements
  const bookNameInput = document.getElementById('bookName');
  const bookName = bookNameInput.value.trim();
  const coverImage = document.getElementById('coverImage');
  const description = document.getElementById('description');
  const bookType = document.getElementById('bookType');
  const price = document.getElementById('price');
  const errorDiv = document.getElementById('addBookError');
  const coverPreview = document.getElementById('coverPreview');
  const previewImg = coverPreview?.querySelector('img');

  if (errorDiv) {
    errorDiv.textContent = '';
    errorDiv.style.display = 'none';
  }

  function showError(message) {
    if (errorDiv) {
      errorDiv.textContent = message;
      errorDiv.style.display = 'block';
    } else {
      console.error(message);
    }
  }

  if (!bookName) {
    showError('Please enter a book name first.');
    return;
  }

  // Construct the Key query parameter safely
  const keyParam = API_KEY ? `&key=${API_KEY}` : '';

  try {
    const encodedName = encodeURIComponent(bookName);
    let data = null;

    // Strategy A: Strict title search
   
    let response = await fetch(
      `https://www.googleapis.com/books/v1/volumes?q=intitle:${encodedName}&maxResults=1${keyParam}`
    );
    
    // Check for explicit rate limits or issues
    if (response.status === 429) {
      showError('Google is rate-limiting requests. Please add a valid API key or try again later.');
      return;
    }

    if (response.ok) {
      data = await response.json();
    }

    // Strategy B Fallback: Broad search
    if (!data || !data.items || data.items.length === 0) {
      console.log('Strict search failed. Trying broad fallback search...');
      response = await fetch(
        `https://www.googleapis.com/books/v1/volumes?q=${encodedName}&maxResults=1${keyParam}`
      );
      
      if (response.status === 429) {
        showError('Google is rate-limiting requests. Please add a valid API key or try again later.');
        return;
      }

      if (response.ok) {
        data = await response.json();
      }
    }

    if (!data || !data.items || data.items.length === 0) {
      showError('No matching books found. Enter details manually.');
      return;
    }

    const book = data.items[0].volumeInfo;

    price.value = await generatePrice(
      book.title,
      book.authors,
      book.firstPublishYear,
      book.price
    );
    // 2. Populate basic text fields safely
    if (bookNameInput) bookNameInput.value = book.title || bookName;
    if (description) description.value = book.description || '';
    
      
    

    // 3. Fix HTTP mixed-content bug for images
    let thumbUrl = book.imageLinks?.thumbnail || '';
    if (thumbUrl.startsWith('http://')) {
      thumbUrl = thumbUrl.replace('http://', 'https://');
    }
    if (coverImage) coverImage.value = thumbUrl;

    // 4. Match Categories
    if (bookType) {
      const categories = [
        'fiction', 'mystery', 'sci-fi', 'fantasy', 'non-fiction', 
        'biography', 'romance', 'thriller', 'horror', 'poetry', 
        'history', 'science'
      ];
      const apiCategory = book.categories?.[0]?.toLowerCase() || '';
      bookType.value = categories.find(cat => apiCategory.includes(cat)) || '';
    }

    // 5. Handle Image Preview Visibility
    if (coverPreview && previewImg) {
      if (thumbUrl) {
        previewImg.src = thumbUrl;
        previewImg.onload = () => { coverPreview.style.display = 'block'; };
        previewImg.onerror = () => {
          coverPreview.style.display = 'none';
          console.warn('Failed to load cover image preview asset.');
        };
      } else {
        coverPreview.style.display = 'none';
      }
    }

  } catch (err) {
    showError('Error fetching book details.');
    console.error('Google Books API connection error:', err);
  }
}
// Image upload handling
document.getElementById('uploadImageBtn').addEventListener('click', () => {
  document.getElementById('imageUpload').click();
});

document.getElementById('imageUpload').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  // Validate file type
  if (!file.type.startsWith('image/')) {
    const errorDiv = document.getElementById('addBookError');
    errorDiv.textContent = 'Please select an image file.';
    errorDiv.style.display = 'block';
    return;
  }

  // Show loading state
  const uploadBtn = document.getElementById('uploadImageBtn');
  const originalBtnText = uploadBtn.innerHTML;
  uploadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Uploading...';
  uploadBtn.disabled = true;

  try {
    // Get token for authorization
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('You must be logged in to upload an image.');
    }

    // Create FormData to send the file
    const formData = new FormData();
    formData.append('file', file);

    // Upload file to /upload-file API
    const uploadResponse = await fetch('/upload-file', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: formData
    });

    const uploadData = await uploadResponse.json();
    if (!uploadResponse.ok) {
      throw new Error(uploadData.ReturnMsg || 'Failed to upload image to server');
    }

    // Ensure the file URL exists in the response
    if (!uploadData.Data || !uploadData.Data.fileUrl) {
      throw new Error('File URL not found in server response');
    }

    // Update cover image URL input and preview with the returned file URL
    const coverImage = document.getElementById('coverImage');
    coverImage.value = uploadData.Data.fileUrl; // Correctly access the file URL

    // Trigger the preview update
    const previewEvent = new Event('input', { bubbles: true });
    coverImage.dispatchEvent(previewEvent);

    // Reset upload button
    uploadBtn.innerHTML = originalBtnText;
    uploadBtn.disabled = false;

    // Hide any error messages
    const errorDiv = document.getElementById('addBookError');
    errorDiv.style.display = 'none';
  } catch (error) {
    console.error('Upload error:', error);
    const errorDiv = document.getElementById('addBookError');
    let errorMessage = 'Failed to upload image. Please try again.';
    if (error.message.includes('network')) {
      errorMessage = 'Network error: Please check your internet connection and try again.';
    } else if (error.message.includes('File URL not found')) {
      errorMessage = 'Upload failed: Server did not return a valid file URL.';
    }
    errorDiv.textContent = errorMessage;
    errorDiv.style.display = 'block';

    // Reset upload button
    uploadBtn.innerHTML = originalBtnText;
    uploadBtn.disabled = false;
  }
});