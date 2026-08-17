require('dotenv').config();
const axios = require('axios');
const mongoose = require('mongoose');
const Book = require('./models/Book');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://13.48.45.238:27017/bookswap';

const headers = {
  'User-Agent': 'BookSwap/1.0 (replace-with-your-email@example.com)',
};

const GOOGLE_BOOKS_API_URL = 'https://www.googleapis.com/books/v1/volumes';

function makeCoverImage(coverId) {
  return coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : '';
}

function normalizeDescription(desc) {
  if (!desc) return '';
  if (typeof desc === 'string') return desc;
  if (typeof desc === 'object' && desc.value) return desc.value;
  return '';
}

function mapBookType(subjects = [], fallback = '') {
  const text = [...subjects, fallback].join(' ').toLowerCase();

  if (text.includes('biography')) return 'biography';
  if (text.includes('fantasy')) return 'fantasy';
  if (text.includes('fiction')) return 'fiction';
  if (text.includes('romance')) return 'romance';
  if (text.includes('history')) return 'history';
  if (text.includes('science')) return 'science';
  if (text.includes('technology')) return 'technology';
  if (text.includes('computer')) return 'technology';
  if (text.includes('business')) return 'business';
  if (text.includes('self-help')) return 'self-help';
  return 'other';
}


async function generatePrice(bookName, authors = [], firstPublishYear = null,price) {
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
    console.warn(`Price lookup failed for "${bookName}": ${err.message}`);
  }

  return ((Math.random() * (15 - 5) + 5).toFixed(2));
}







/**
 * Gets the Google Books list price, reduces old books by 15-20%, and uses a
 * random 5-15 fallback when Google does not provide a price.
 */


async function saveBook(bookData) {
    try {
      // 1. Check for duplicate using the unique Open Library Key
      const existingBook = await Book.findOne({
        openLibraryKey: bookData.openLibraryKey 
      });
  
      if (existingBook) {
        console.log(`Skipped duplicate: ${bookData.bookName} (${bookData.openLibraryKey})`);
        return;
      }
  
      const price = await generatePrice(
        bookData.bookName,
        bookData.authors,
        bookData.firstPublishYear,
        bookData.price
      );
console.log(price);

      await Book.create({
        bookName: bookData.bookName || "Unknown Book",
        coverImage: bookData.coverImage || "",
        description: bookData.description || "No description available",
        price,
        addedBy: null,
        bookType: bookData.bookType || "other",
        available: false,
        openLibraryKey: bookData.openLibraryKey,
      });
  
      console.log(`Saved: ${bookData.bookName} (${price})`);
    } catch (err) {
      console.log(`Failed: ${bookData.bookName} -> ${err.message}`);
    }
  }
async function importBySubject(subject, limit = 100) {
  try {
    const url = `https://openlibrary.org/subjects/${encodeURIComponent(subject.toLowerCase())}.json?limit=${limit}`;
    const { data } = await axios.get(url, { headers, timeout: 20000 });

    if (!data.works || !Array.isArray(data.works)) {
      console.log(`No works found for ${subject}`);
      return;
    }

    for (const item of data.works) {
      const detail = await fetchWorkDetails(item.key);
      const description = normalizeDescription(detail?.description);
      const subjects = detail?.subjects || item.subject || [];

      await saveBook({
        bookName: item.title,
        coverImage: makeCoverImage(item.cover_id),
        description,
        bookType: mapBookType(subjects, subject),
        openLibraryKey: item.key,
        authors: (item.authors || []).map((a) => a.name).filter(Boolean),
        firstPublishYear: item.first_publish_year || null,
      });

      await new Promise((resolve) => setTimeout(resolve, 300));
    }

    console.log(`Finished subject: ${subject}`);
  } catch (err) {
    console.error(`Import error for ${subject}: ${err.message}`);
  }
}

async function main() {
  await mongoose.connect(MONGO_URI);
  console.log('MongoDB connected');

  const subjects = [
    'fantasy',
    'biography',
    'business',
    'romance',
    'history',
    'science',
    'technology',
    'fiction',
    'self-help',
  ];

  for (const subject of subjects) {
    await importBySubject(subject, 100);
  }

  console.log('Import completed');
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Fatal error:', err);
  await mongoose.disconnect();
}); 
