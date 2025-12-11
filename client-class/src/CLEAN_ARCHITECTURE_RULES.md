# Clean Architecture Rules for React Client (Class Components - Feature-based)

## Overview

Clean Architecture trên Client (React) tập trung vào việc tách biệt **UI**, **State**, và **Business Logic/Side Effects**. Dự án này sử dụng **Class Components** thay vì Hooks, kết hợp với mô hình **Feature-based** để tổ chức code, giúp project dễ scale và maintain.

---

## Core Principles

### 1. Separation of Concerns [Icon: Layers]
- **Components:** Chỉ lo việc hiển thị UI (Presentational) và local interactions.
- **Services:** Chịu trách nhiệm gọi API, xử lý data raw từ server.
- **Lifecycle Methods:** Quản lý state và side effects thông qua `componentDidMount`, `componentDidUpdate`, `componentWillUnmount`.
- **Features:** Gom nhóm các thành phần liên quan đến một domain cụ thể.

### 2. Dependency Rule [Icon: ArrowDown]
- Components **should not** call `fetch` or `axios` directly.
- Components **nên** gọi qua Services.
- Feature này **hạn chế** import trực tiếp từ feature khác (trừ khi là feature `shared` hoặc `core`).

---

## Folder Structure (Top-Level)

```
client-class/src/
├── assets/                 # Images, fonts, icons shared
├── components/             # SHARED UI Components (Buttons, Inputs, Modals)
├── config/                 # App configuration (env vars, firebase init)
├── constants/              # Global constants
├── context/                # Global Contexts (Auth, Theme)
├── layouts/                # Page layouts (DashboardLayout, AuthLayout)
├── pages/                  # Route components (Entry points for features)
├── services/               # Base API configuration (axios instance)
├── utils/                  # SHARED Utility functions
├── features/               # Feature-based modules (The Core Codebase)
│   ├── auth/
│   ├── posts/
│   ├── stories/
│   └── calendar/
└── App.jsx
```

---

## Feature Structure Rules

Mỗi feature trong `src/features/` nên tuân theo cấu trúc chuẩn:

```
src/features/posts/
├── api/                    # (Optional) Feature-specific API endpoints config
├── components/             # Components CHỈ dùng trong feature này
│   ├── PostList.jsx
│   ├── PostCard.jsx
│   └── Editor/
├── services/               # API calls riêng cho feature (PostService)
│   └── posts.service.js
├── utils/                  # Helper functions riêng cho feature
├── types/                  # (Optional) JSDoc or TS types
└── index.js                # Public API của feature (Export những gì cần thiết ra ngoài)
```

**Quy tắc:**
- [ ] Code in `features/A` should NOT import via messy relative paths from `features/B`.
- [ ] Nếu `features/A` và `features/B` cần dùng chung component -> Move vào `src/components/`.
- [ ] Nếu component quá phức tạp -> Tách nhỏ thành sub-components ngay trong feature.

---

## Layer Responsibilities

### 1. UI Components (`components/**/*.jsx`) - Class Component

**Nhiệm vụ:** Render HTML, CSS, quản lý state và lifecycle.

**Rules:**
```javascript
class MyComponent extends Component {
  state = { /* local state */ };
  
  // Lifecycle methods cho side effects
  componentDidMount() { /* fetch data */ }
  componentDidUpdate(prevProps, prevState) { /* react to changes */ }
  componentWillUnmount() { /* cleanup */ }
  
  render() { return /* JSX */; }
}
```

- Giữ `render()` đơn giản, chỉ render UI.
- Logic phức tạp tách ra thành methods riêng trong class.
- Side effects (API calls) đặt trong lifecycle methods.
- Nhận data qua Props hoặc Context.

### 2. Container Components (Smart Components)

**Nhiệm vụ:** Quản lý state, gọi Services, truyền data xuống Presentational Components.

```javascript
class PostContainer extends Component {
  state = {
    posts: [],
    isLoading: false,
    error: null
  };

  componentDidMount() {
    this.fetchPosts();
  }

  fetchPosts = async () => {
    this.setState({ isLoading: true });
    try {
      const posts = await PostService.getPosts();
      this.setState({ posts, isLoading: false });
    } catch (error) {
      this.setState({ error, isLoading: false });
    }
  };

  render() {
    const { posts, isLoading, error } = this.state;
    return <PostList posts={posts} isLoading={isLoading} error={error} />;
  }
}
```

### 3. Presentational Components (Dumb Components)

**Nhiệm vụ:** Chỉ render UI dựa trên props.

```javascript
class PostCard extends Component {
  render() {
    const { post, onEdit, onDelete } = this.props;
    return (
      <div className="post-card">
        <h3>{post.title}</h3>
        <button onClick={() => onEdit(post.id)}>Edit</button>
        <button onClick={() => onDelete(post.id)}>Delete</button>
      </div>
    );
  }
}
```

### 4. Services (`services/*.js` hoặc `feature/services/*.js`)

**Nhiệm vụ:** Giao tiếp với Backend/External APIs.

**Rules:**
- Là plain JS objects/classes/functions.
- **SHOULD NOT** contain React lifecycle or JSX.
- **SHOULD NOT** contain display/UI logic (toast, alert - unless inject mechanism is used).
- Return Promise (data) hoặc throw Error.
- Input/Output nên được normalized (Mappers) nếu API trả về data xấu.

---

## Workflow Example: Feature "Create Post"

### Step 1: Service (Call API)
`src/features/posts/services/posts.service.js`
```javascript
import api from '@/services/api'; // axios instance

export const PostService = {
  createPost: async (postData) => {
    const response = await api.post('/posts', postData);
    return response.data;
  },
  
  getPosts: async () => {
    const response = await api.get('/posts');
    return response.data;
  }
};
```

### Step 2: Component (Class-based với State và Lifecycle)
`src/features/posts/components/PostEditor.jsx`
```jsx
import React, { Component } from 'react';
import { PostService } from '../services/posts.service';
import { toast } from 'react-hot-toast';

class PostEditor extends Component {
  state = {
    content: '',
    isLoading: false
  };

  handleContentChange = (e) => {
    this.setState({ content: e.target.value });
  };

  handlePublish = async () => {
    const { content } = this.state;
    this.setState({ isLoading: true });

    try {
      await PostService.createPost({ content });
      toast.success('Posted!');
      this.setState({ content: '' });
    } catch (error) {
      toast.error('Failed to post');
    } finally {
      this.setState({ isLoading: false });
    }
  };

  render() {
    const { content, isLoading } = this.state;
    
    return (
      <div className="post-editor">
        <textarea 
          value={content}
          onChange={this.handleContentChange}
          placeholder="What's on your mind?"
        />
        <button 
          onClick={this.handlePublish} 
          disabled={isLoading}
        >
          {isLoading ? 'Publishing...' : 'Publish'}
        </button>
      </div>
    );
  }
}

export default PostEditor;
```

---

## Class Component Patterns

### 1. Binding Methods

**Cách 1: Arrow function (Recommended)**
```javascript
class MyComponent extends Component {
  handleClick = () => {
    // `this` tự động bind
  };
}
```

**Cách 2: Bind trong constructor**
```javascript
class MyComponent extends Component {
  constructor(props) {
    super(props);
    this.handleClick = this.handleClick.bind(this);
  }
  
  handleClick() {
    // ...
  }
}
```

### 2. Refs - createRef()

```javascript
class TextInput extends Component {
  inputRef = React.createRef();

  focusInput = () => {
    this.inputRef.current.focus();
  };

  render() {
    return <input ref={this.inputRef} />;
  }
}
```

### 3. Error Boundaries

```javascript
class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Log error
    console.error(error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return <h1>Something went wrong.</h1>;
    }
    return this.props.children;
  }
}
```

### 4. Higher-Order Components (HOC) - Thay thế Custom Hooks

```javascript
// withLoading.jsx - HOC pattern
const withLoading = (WrappedComponent) => {
  return class extends Component {
    render() {
      const { isLoading, ...props } = this.props;
      
      if (isLoading) {
        return <div className="spinner">Loading...</div>;
      }
      
      return <WrappedComponent {...props} />;
    }
  };
};

export default withLoading;
```

---

## Styling Rules

- Sử dụng **Vanilla CSS** hoặc CSS Modules làm chính.
- Hạn chế inline style `style={{}}` trừ khi giá trị động.
- Class logic phức tạp -> Dùng template literals hoặc `classnames` library.

```javascript
// Ví dụ sử dụng classnames
import classNames from 'classnames';

class Button extends Component {
  render() {
    const { primary, disabled } = this.props;
    const className = classNames('btn', {
      'btn-primary': primary,
      'btn-disabled': disabled
    });
    
    return <button className={className}>{this.props.children}</button>;
  }
}
```

---

## Anti-Patterns [Icon: AlertTriangle]

- [Icon: XCircle] **God Components:** 1 file component > 300 dòng làm quá nhiều việc. -> Tách Component con.
- [Icon: XCircle] **Prop Drilling:** Truyền props qua quá 3 level component. -> Dùng Context hoặc Compound Component Pattern.
- [Icon: XCircle] **API in render():** Gọi API trong method render. -> Chuyển sang lifecycle methods.
- [Icon: XCircle] **Hardcoded Strings:** Text hiển thị nhiều nơi, Magic numbers. -> Move vào Constants.
- [Icon: XCircle] **Direct State Mutation:** `this.state.value = 'new'` -> Luôn dùng `this.setState()`.
- [Icon: XCircle] **Missing Cleanup:** Did not clean up subscriptions/timers in `componentWillUnmount`.

---

## Review Checklist

- [ ] Is component 'Clean'? (Logic separated from render).
- [ ] Presentational vs Container được phân tách rõ ràng?
- [ ] Are API calls placed in Services?
- [ ] Lifecycle methods được sử dụng đúng cách?
- [ ] File nằm đúng Feature folder chưa?
- [ ] Naming: PascalCase cho Component (`PostCard.jsx`), camelCase cho services/utils (`posts.service.js`).
- [ ] Có cleanup trong `componentWillUnmount` nếu cần?
- [ ] Refs được tạo bằng `createRef()` thay vì string refs?
