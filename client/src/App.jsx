import { useEffect, useState } from 'react';
import { listTodos, createTodo, updateTodo, deleteTodo } from './api.js';

export default function App() {
  const [todos, setTodos] = useState([]);
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState([]); // ids playing the exit animation

  // Runs an API call and shows a message if it fails
  const run = async (action) => {
    try {
      setError('');
      await action();
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    run(async () => setTodos(await listTodos()));
  }, []);

  const add = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    run(async () => {
      const todo = await createTodo(title);
      setTodos((list) => [todo, ...list]);
      setTitle('');
    });
  };

  const toggle = (todo) =>
    run(async () => {
      const saved = await updateTodo(todo._id, { completed: !todo.completed });
      setTodos((list) => list.map((t) => (t._id === saved._id ? saved : t)));
    });

  const remove = (id) =>
    run(async () => {
      await deleteTodo(id);
      setRemoving((ids) => [...ids, id]);
      setTimeout(() => setTodos((list) => list.filter((t) => t._id !== id)), 300);
    });

  const done = todos.filter((t) => t.completed).length;
  const percent = todos.length ? Math.round((done / todos.length) * 100) : 0;

  return (
    <main>
      <h1>To-Do List </h1>

      <div className="progress" role="progressbar" aria-label="Tasks completed" aria-valuenow={percent}>
        <div style={{ width: `${percent}%` }} />
      </div>

      <form onSubmit={add}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What needs to be done?"
          aria-label="New task"
          maxLength={200}
        />
        <button type="submit" className="add">Add</button>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      {!error && todos.length === 0 && <p className="empty">✨ No tasks yet. Add your first one!</p>}

      <ul>
        {todos.map((todo) => (
          <li key={todo._id} className={removing.includes(todo._id) ? 'leaving' : ''}>
            <label className={todo.completed ? 'done' : ''}>
              <input type="checkbox" checked={todo.completed} onChange={() => toggle(todo)} />
              <span>{todo.title}</span>
            </label>
            <button className="delete" onClick={() => remove(todo._id)}>Delete</button>
          </li>
        ))}
      </ul>

      <p className="count">{todos.length - done} task(s) left · {percent}% done</p>
    </main>
  );
}