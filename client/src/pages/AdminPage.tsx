import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, type QuestionWithCategory } from '../api';
import type { ApiCategory, MediaType } from '../game/types';
import './AdminPage.css';

const POINT_OPTIONS = [200, 400, 600, 800, 1000];
const MAX_MEDIA_SECONDS = 15;

const emptyQuestion = {
  category_id: 0,
  prompt: '',
  option_a: '',
  option_b: '',
  option_c: '',
  correct_option: 0,
  point_value: 200,
  media_type: null as MediaType | null,
  media_url: null as string | null,
};

function readVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(video.src);
      resolve(video.duration);
    };
    video.onerror = () => {
      URL.revokeObjectURL(video.src);
      reject(new Error('Could not read video metadata'));
    };
    video.src = URL.createObjectURL(file);
  });
}

export function AdminPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [questions, setQuestions] = useState<QuestionWithCategory[]>([]);
  const [filterCategory, setFilterCategory] = useState<number | ''>('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategory, setEditingCategory] = useState<ApiCategory | null>(null);
  const [questionForm, setQuestionForm] = useState(emptyQuestion);
  const [editingQuestionId, setEditingQuestionId] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const load = useCallback(async () => {
    const [cats, qs] = await Promise.all([api.getCategories(), api.getQuestions()]);
    setCategories(cats);
    setQuestions(qs);
    setQuestionForm((f) => (f.category_id ? f : { ...f, category_id: cats[0]?.id ?? 0 }));
  }, []);

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, [load]);

  const showMessage = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 3000);
  };

  const handleSeed = async () => {
    try {
      const result = await api.seed();
      showMessage(`Seeded ${result.categories} categories and ${result.questions} questions`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Seed failed');
    }
  };

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) return;
    try {
      await api.createCategory(newCategoryName.trim());
      setNewCategoryName('');
      showMessage('Category created');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    }
  };

  const handleUpdateCategory = async () => {
    if (!editingCategory) return;
    try {
      await api.updateCategory(editingCategory.id, editingCategory.name);
      setEditingCategory(null);
      showMessage('Category updated');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    if (!confirm('Delete this category and all its questions?')) return;
    try {
      await api.deleteCategory(id);
      showMessage('Category deleted');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    }
  };

  const handleMediaFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const mediaType: MediaType | null = file.type.startsWith('image/')
      ? 'image'
      : file.type === 'video/mp4'
        ? 'video'
        : null;
    if (!mediaType) {
      setError('Unsupported file type. Use an image (PNG/JPEG/GIF/WEBP) or an MP4 video.');
      return;
    }

    if (mediaType === 'video') {
      try {
        const duration = await readVideoDuration(file);
        if (duration > MAX_MEDIA_SECONDS) {
          setError(`Video must be ${MAX_MEDIA_SECONDS} seconds or shorter (this one is ${Math.round(duration)}s).`);
          return;
        }
      } catch {
        setError('Could not verify video length. Please try a different file.');
        return;
      }
    }

    setUploadingMedia(true);
    setError('');
    try {
      const { url } = await api.uploadMedia(file);
      setQuestionForm((f) => ({ ...f, media_type: mediaType, media_url: url }));
      showMessage('Media uploaded');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleRemoveMedia = () => {
    setQuestionForm((f) => ({ ...f, media_type: null, media_url: null }));
  };

  const handleSaveQuestion = async () => {
    if (!questionForm.prompt || !questionForm.option_a || !questionForm.option_b || !questionForm.option_c) {
      setError('Fill in all question fields');
      return;
    }
    try {
      if (editingQuestionId) {
        await api.updateQuestion(editingQuestionId, questionForm);
        showMessage('Question updated');
      } else {
        await api.createQuestion(questionForm);
        showMessage('Question created');
      }
      setQuestionForm({ ...emptyQuestion, category_id: categories[0]?.id ?? 0 });
      setEditingQuestionId(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    }
  };

  const handleEditQuestion = (q: QuestionWithCategory) => {
    setEditingQuestionId(q.id);
    setQuestionForm({
      category_id: q.category_id,
      prompt: q.prompt,
      option_a: q.option_a,
      option_b: q.option_b,
      option_c: q.option_c,
      correct_option: q.correct_option,
      point_value: q.point_value,
      media_type: q.media_type ?? null,
      media_url: q.media_url ?? null,
    });
  };

  const handleDeleteQuestion = async (id: number) => {
    if (!confirm('Delete this question?')) return;
    try {
      await api.deleteQuestion(id);
      showMessage('Question deleted');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    }
  };

  const filteredQuestions = filterCategory
    ? questions.filter((q) => q.category_id === filterCategory)
    : questions;

  return (
    <div className="admin-page">
      <header className="admin-header">
        <h1>Question Repository Admin</h1>
        <div>
          <button onClick={() => navigate('/')}>Back to Game</button>
          <button onClick={handleSeed} className="seed-btn">Reset Sample Data</button>
        </div>
      </header>

      {message && <p className="admin-message">{message}</p>}
      {error && <p className="admin-error">{error}</p>}

      <section className="admin-section">
        <h2>Categories</h2>
        <div className="admin-row">
          <input
            placeholder="New category name"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
          />
          <button onClick={handleCreateCategory}>Add Category</button>
        </div>
        <ul className="admin-list">
          {categories.map((cat) => (
            <li key={cat.id}>
              {editingCategory?.id === cat.id ? (
                <>
                  <input
                    value={editingCategory.name}
                    onChange={(e) => setEditingCategory({ ...cat, name: e.target.value })}
                  />
                  <button onClick={handleUpdateCategory}>Save</button>
                  <button onClick={() => setEditingCategory(null)}>Cancel</button>
                </>
              ) : (
                <>
                  <span>{cat.name}</span>
                  <button onClick={() => setEditingCategory(cat)}>Edit</button>
                  <button onClick={() => handleDeleteCategory(cat.id)}>Delete</button>
                </>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="admin-section">
        <h2>{editingQuestionId ? 'Edit Question' : 'Add Question'}</h2>
        <div className="question-form">
          <label>
            Category
            <select
              value={questionForm.category_id}
              onChange={(e) => setQuestionForm({ ...questionForm, category_id: Number(e.target.value) })}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label>
            Point Value
            <select
              value={questionForm.point_value}
              onChange={(e) => setQuestionForm({ ...questionForm, point_value: Number(e.target.value) })}
            >
              {POINT_OPTIONS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </label>
          <label>
            Prompt
            <textarea
              value={questionForm.prompt}
              onChange={(e) => setQuestionForm({ ...questionForm, prompt: e.target.value })}
              rows={2}
            />
          </label>
          <label>
            Media (optional — image or MP4 video up to {MAX_MEDIA_SECONDS}s)
            <input type="file" accept="image/png,image/jpeg,image/gif,image/webp,video/mp4" onChange={handleMediaFileChange} disabled={uploadingMedia} />
          </label>
          {uploadingMedia && <p className="admin-message">Uploading…</p>}
          {questionForm.media_url && (
            <div className="media-preview">
              {questionForm.media_type === 'video' ? (
                <video src={questionForm.media_url} controls muted />
              ) : (
                <img src={questionForm.media_url} alt="Question media preview" />
              )}
              <button type="button" onClick={handleRemoveMedia}>Remove Media</button>
            </div>
          )}
          {(['option_a', 'option_b', 'option_c'] as const).map((key, i) => (
            <label key={key}>
              Option {String.fromCharCode(65 + i)}
              <input
                value={questionForm[key]}
                onChange={(e) => setQuestionForm({ ...questionForm, [key]: e.target.value })}
              />
            </label>
          ))}
          <label>
            Correct Answer
            <select
              value={questionForm.correct_option}
              onChange={(e) => setQuestionForm({ ...questionForm, correct_option: Number(e.target.value) })}
            >
              <option value={0}>A</option>
              <option value={1}>B</option>
              <option value={2}>C</option>
            </select>
          </label>
          <div className="form-actions">
            <button onClick={handleSaveQuestion}>{editingQuestionId ? 'Update' : 'Create'} Question</button>
            {editingQuestionId && (
              <button onClick={() => { setEditingQuestionId(null); setQuestionForm({ ...emptyQuestion, category_id: categories[0]?.id ?? 0 }); }}>
                Cancel
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="admin-section">
        <h2>
          Questions
          <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value ? Number(e.target.value) : '')}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </h2>
        <div className="questions-table-wrap">
          <table className="questions-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Points</th>
                <th>Prompt</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredQuestions.map((q) => (
                <tr key={q.id}>
                  <td>{q.category_name ?? categories.find((c) => c.id === q.category_id)?.name}</td>
                  <td>{q.point_value}</td>
                  <td>
                    {q.media_type === 'video' ? '🎬 ' : q.media_type === 'image' ? '🖼️ ' : ''}
                    {q.prompt}
                  </td>
                  <td>
                    <button onClick={() => handleEditQuestion(q)}>Edit</button>
                    <button onClick={() => handleDeleteQuestion(q.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
