import { getDb } from './db.js';

const SEED_DATA: { category: string; questions: { prompt: string; options: [string, string, string]; correct: number; points: number }[] }[] = [
  {
    category: 'Science',
    questions: [
      { prompt: 'What is the chemical symbol for gold?', options: ['Go', 'Au', 'Ag'], correct: 1, points: 200 },
      { prompt: 'How many planets are in our solar system?', options: ['7', '8', '9'], correct: 1, points: 400 },
      { prompt: 'What gas do plants absorb from the atmosphere?', options: ['Oxygen', 'Nitrogen', 'Carbon dioxide'], correct: 2, points: 600 },
      { prompt: 'What is the speed of light approximately?', options: ['300,000 km/s', '150,000 km/s', '30,000 km/s'], correct: 0, points: 800 },
      { prompt: 'What particle carries a positive charge in an atom nucleus?', options: ['Electron', 'Neutron', 'Proton'], correct: 2, points: 1000 },
    ],
  },
  {
    category: 'History',
    questions: [
      { prompt: 'Who was the first President of the United States?', options: ['Thomas Jefferson', 'George Washington', 'John Adams'], correct: 1, points: 200 },
      { prompt: 'In what year did World War II end?', options: ['1943', '1945', '1947'], correct: 1, points: 400 },
      { prompt: 'The Great Wall is located in which country?', options: ['Japan', 'China', 'Korea'], correct: 1, points: 600 },
      { prompt: 'Who discovered penicillin?', options: ['Alexander Fleming', 'Marie Curie', 'Louis Pasteur'], correct: 0, points: 800 },
      { prompt: 'The Renaissance began in which country?', options: ['France', 'England', 'Italy'], correct: 2, points: 1000 },
    ],
  },
  {
    category: 'Geography',
    questions: [
      { prompt: 'What is the capital of France?', options: ['London', 'Paris', 'Berlin'], correct: 1, points: 200 },
      { prompt: 'Which is the largest ocean on Earth?', options: ['Atlantic', 'Indian', 'Pacific'], correct: 2, points: 400 },
      { prompt: 'What is the longest river in the world?', options: ['Amazon', 'Nile', 'Mississippi'], correct: 1, points: 600 },
      { prompt: 'Mount Everest is located in which mountain range?', options: ['Alps', 'Andes', 'Himalayas'], correct: 2, points: 800 },
      { prompt: 'Which country has the largest land area?', options: ['Canada', 'China', 'Russia'], correct: 2, points: 1000 },
    ],
  },
  {
    category: 'Literature',
    questions: [
      { prompt: 'Who wrote "Romeo and Juliet"?', options: ['Charles Dickens', 'William Shakespeare', 'Jane Austen'], correct: 1, points: 200 },
      { prompt: 'In "The Hobbit", what is the protagonist\'s name?', options: ['Frodo', 'Bilbo', 'Gandalf'], correct: 1, points: 400 },
      { prompt: 'Who wrote "1984"?', options: ['George Orwell', 'Aldous Huxley', 'Ray Bradbury'], correct: 0, points: 600 },
      { prompt: '"To be or not to be" is from which play?', options: ['Macbeth', 'Hamlet', 'Othello'], correct: 1, points: 800 },
      { prompt: 'Who wrote "Pride and Prejudice"?', options: ['Emily Brontë', 'Jane Austen', 'Charlotte Brontë'], correct: 1, points: 1000 },
    ],
  },
  {
    category: 'Sports',
    questions: [
      { prompt: 'How many players are on a basketball team on court?', options: ['4', '5', '6'], correct: 1, points: 200 },
      { prompt: 'Which country won the 2018 FIFA World Cup?', options: ['Brazil', 'Germany', 'France'], correct: 2, points: 400 },
      { prompt: 'In tennis, what is a score of zero called?', options: ['Nil', 'Love', 'Zero'], correct: 1, points: 600 },
      { prompt: 'The Olympics are held every how many years?', options: ['2', '3', '4'], correct: 2, points: 800 },
      { prompt: 'Which sport uses a puck?', options: ['Soccer', 'Hockey', 'Cricket'], correct: 1, points: 1000 },
    ],
  },
  {
    category: 'Pop Culture',
    questions: [
      { prompt: 'What movie features the character Iron Man?', options: ['DC Universe', 'Marvel Universe', 'Star Wars'], correct: 1, points: 200 },
      { prompt: 'Who is known as the "King of Pop"?', options: ['Elvis Presley', 'Michael Jackson', 'Prince'], correct: 1, points: 400 },
      { prompt: 'What streaming service created "Stranger Things"?', options: ['Hulu', 'Netflix', 'Disney+'], correct: 1, points: 600 },
      { prompt: 'Which band sang "Bohemian Rhapsody"?', options: ['The Beatles', 'Queen', 'Led Zeppelin'], correct: 1, points: 800 },
      { prompt: 'What year did the first iPhone release?', options: ['2005', '2007', '2009'], correct: 1, points: 1000 },
    ],
  },
  {
    category: 'Math',
    questions: [
      { prompt: 'What is 15 × 4?', options: ['50', '60', '70'], correct: 1, points: 200 },
      { prompt: 'What is the value of π rounded to two decimals?', options: ['3.12', '3.14', '3.16'], correct: 1, points: 400 },
      { prompt: 'How many degrees are in a triangle?', options: ['180', '360', '90'], correct: 0, points: 600 },
      { prompt: 'What is the square root of 144?', options: ['10', '11', '12'], correct: 2, points: 800 },
      { prompt: 'What is 2 to the power of 10?', options: ['512', '1024', '2048'], correct: 1, points: 1000 },
    ],
  },
  {
    category: 'Art',
    questions: [
      { prompt: 'Who painted the Mona Lisa?', options: ['Van Gogh', 'Leonardo da Vinci', 'Picasso'], correct: 1, points: 200 },
      { prompt: 'What color do you get mixing red and blue?', options: ['Green', 'Purple', 'Orange'], correct: 1, points: 400 },
      { prompt: 'Which art movement is Salvador Dalí associated with?', options: ['Impressionism', 'Surrealism', 'Cubism'], correct: 1, points: 600 },
      { prompt: 'The Sistine Chapel ceiling was painted by whom?', options: ['Raphael', 'Michelangelo', 'Donatello'], correct: 1, points: 800 },
      { prompt: 'Which country is Frida Kahlo from?', options: ['Spain', 'Mexico', 'Argentina'], correct: 1, points: 1000 },
    ],
  },
];

export function seedDatabase(): { categories: number; questions: number } {
  const db = getDb();

  db.exec('DELETE FROM questions');
  db.exec('DELETE FROM categories');

  const insertCategory = db.prepare('INSERT INTO categories (name) VALUES (?)');
  const insertQuestion = db.prepare(`
    INSERT INTO questions (category_id, prompt, option_a, option_b, option_c, correct_option, point_value)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  let questionCount = 0;

  const seedAll = db.transaction(() => {
    for (const entry of SEED_DATA) {
      const result = insertCategory.run(entry.category);
      const categoryId = result.lastInsertRowid as number;

      for (const q of entry.questions) {
        insertQuestion.run(categoryId, q.prompt, q.options[0], q.options[1], q.options[2], q.correct, q.points);
        questionCount++;
      }
    }
  });

  seedAll();

  return { categories: SEED_DATA.length, questions: questionCount };
}
