# Frontend Development Guidelines

## Component Development Philosophy

### Nguyên tắc Reusable Components
- **Tư duy component nhỏ**: Tách thành các component có thể tái sử dụng
- **Ví dụ common components cần tạo**:
  - `IconPicker` - Bộ chọn icon (dùng ở nhiều chỗ)
  - `HashtagInput` - Input với hashtag suggestions
  - `PostPreview` - Preview post cho different platforms  
  - `AccountSelector` - Chọn social accounts
  - `MediaUploader` - Upload và manage media files
  - `DateTimePicker` - Chọn thời gian schedule

### Component Structure Pattern:
```jsx
// ✅ Good - Reusable component
class IconPicker extends Component {
  constructor(props) {
    super(props);
    this.state = {
      selectedIcon: props.defaultIcon || null,
      searchTerm: ''
    };
  }

  handleSelect = (icon) => {
    this.setState({ selectedIcon: icon });
    if (this.props.onSelect) {
      this.props.onSelect(icon);
    }
  };

  render() {
    // Clean, focused UI
  }
}

// Usage in multiple places
<IconPicker onSelect={this.handleIconChange} />
```

## UI/UX Design Principles  

### Đơn giản và Rõ ràng
- **Minimalist design**: Ít elements, nhiều white space
- **Clear hierarchy**: Typography và spacing rõ ràng
- **Intuitive navigation**: User biết làm gì tiếp theo
- **Consistent patterns**: Cùng 1 action có cùng UI pattern

### Flexible Architecture
- **Platform agnostic**: Dễ thêm social platforms mới
- **Feature extensible**: Không phá vỡ features cũ khi thêm mới
- **Component composable**: Combine components để tạo complex UI

### Example Flexible Design:
```jsx
// ✅ Good - Flexible for any platform
class SocialAccountCard extends Component {
  render() {
    const { account, onConnect, onDisconnect, isConnected } = this.props;
    
    return (
      <div className="account-card">
        <PlatformIcon platform={account.platform} />
        <div className="account-info">
          <h3>{account.name}</h3>
          <p>{account.type}</p>
        </div>
        <ConnectionButton 
          isConnected={isConnected}
          onConnect={() => onConnect(account)}
          onDisconnect={() => onDisconnect(account)}
        />
      </div>
    );
  }
}
```

## State Management Guidelines

### Class Component State
- **Local state**: Dùng `this.state` cho component-specific data
- **Prop drilling**: Pass data qua props, tránh global state khi không cần
- **State lifting**: Lift state lên parent khi multiple children cần

### Complex State Management:
```jsx
class PostComposer extends Component {
  constructor(props) {
    super(props);
    this.state = {
      // Post content
      content: '',
      media: [],
      
      // Platform selection
      selectedPlatforms: [],
      
      // Scheduling  
      scheduleTime: null,
      
      // UI states
      isLoading: false,
      errors: {}
    };
  }

  // Clean methods for state updates
  updateContent = (content) => {
    this.setState({ content });
  };

  togglePlatform = (platform) => {
    this.setState(prevState => ({
      selectedPlatforms: prevState.selectedPlatforms.includes(platform)
        ? prevState.selectedPlatforms.filter(p => p !== platform)
        : [...prevState.selectedPlatforms, platform]
    }));
  };
}
```

## API Integration Patterns

### Service Layer Usage:
```jsx
class PostsList extends Component {
  constructor(props) {
    super(props);
    this.state = {
      posts: [],
      isLoading: true,
      error: null
    };
  }

  componentDidMount() {
    this.fetchPosts();
  }

  fetchPosts = async () => {
    try {
      this.setState({ isLoading: true, error: null });
      
      // Use service layer
      const posts = await postsService.getPosts(this.props.accountId);
      
      this.setState({ posts, isLoading: false });
    } catch (error) {
      console.error('Lỗi tải posts:', error);
      this.setState({ 
        error: 'Không thể tải posts. Vui lòng thử lại.', 
        isLoading: false 
      });
      toast.error('Lỗi tải dữ liệu');
    }
  };
}
```

## UI Language: English Only

### UI Text Guidelines:
- **User messages**: All in English
- **Error messages**: English with technical terms
- **Button labels**: English
- **Placeholders**: English
- **AI Responses**: Always respond to AI/Copilot in Vietnamese

### Examples:
```jsx
// ✅ Good - English UI with Vietnamese AI explanations
const messages = {
  success: 'Post published successfully to Facebook!',
  error: 'Instagram API connection failed. Please try again.',
  loading: 'Loading posts...',
  empty: 'No posts available',
  validation: 'Please select at least one social account'
};

// UI elements
<button>Publish Post</button>
<input placeholder="Enter your post content..." />
<label>Select publish time</label>

// Khi AI hỏi về code này, giải thích bằng tiếng Việt:
// "Component này hiển thị các message status cho user interface"
```

## Styling Approach

### CSS/Styling Standards:
- **Tailwind CSS**: Primary styling framework
- **Component-scoped styles**: Tránh global CSS conflicts
- **Responsive design**: Mobile-first approach
- **Clean utilities**: Sử dụng utility classes hợp lý

### Design System:
```jsx
// ✅ Good - Consistent design tokens
const styles = {
  colors: {
    primary: 'blue-600',
    success: 'green-500', 
    error: 'red-500',
    text: 'slate-700',
    background: 'slate-50'
  },
  
  spacing: {
    xs: 'p-2',
    sm: 'p-4', 
    md: 'p-6',
    lg: 'p-8'
  },
  
  buttons: {
    primary: 'bg-blue-600 hover:bg-blue-700 text-white',
    secondary: 'bg-slate-200 hover:bg-slate-300 text-slate-700'
  }
};
```

## Complex Feature Implementation

### Scheduling System Example:
```jsx
// Flexible scheduling that works across platforms
class PostScheduler extends Component {
  constructor(props) {
    super(props);
    this.state = {
      scheduledPosts: [],
      selectedDate: new Date()
    };
  }

  // Works for any platform - Facebook, Instagram, future platforms
  schedulePost = async (postData, scheduleTime) => {
    try {
      // Save to database for scheduling
      const scheduledPost = await postsService.createDraft({
        ...postData,
        scheduledTime: scheduleTime,
        status: 'SCHEDULED'
      });
      
      // Set up background job (if needed)
      this.setupScheduleJob(scheduledPost.id, scheduleTime);
      
      toast.success('Đã lên lịch đăng bài thành công');
    } catch (error) {
      toast.error('Lỗi lên lịch. Vui lòng thử lại.');
    }
  };
}
```

## Code Quality Standards

### Clean Code Principles:
- **Meaningful names**: Function và variable names rõ ràng
- **Single responsibility**: Mỗi component/method làm 1 việc
- **DRY principle**: Tránh duplicate code
- **Easy to maintain**: Code dễ đọc, dễ sửa

### Maintainable Architecture:
```jsx
// ✅ Good - Easy to extend
class PlatformManager {
  static supportedPlatforms = ['facebook', 'instagram', 'google'];
  
  static addPlatform = (platformConfig) => {
    // Easy to add new platforms without breaking existing code
    this.supportedPlatforms.push(platformConfig.name);
  };
  
  static getPlatformComponent = (platform) => {
    const components = {
      facebook: FacebookCard,
      instagram: InstagramCard,
      google: GoogleCard
    };
    return components[platform] || DefaultPlatformCard;
  };
}
```

## Development Workflow

### Feature Development Process:
1. **Analyze requirements**: Xác định components cần tái sử dụng
2. **Check existing components**: Kiểm tra đã có component tương tự chưa
3. **Design component API**: Props interface rõ ràng
4. **Implement component**: Clean, focused implementation  
5. **Test integration**: Test với different use cases
6. **Document usage**: Comment và example usage

### Testing Approach:
```jsx
// Manual testing checklist for each component
// ✅ Works with different props
// ✅ Handles loading states
// ✅ Shows proper error messages
// ✅ Responsive on mobile
// ✅ Accessible (keyboard navigation)
```

## Performance Considerations

### Optimization Strategies:
- **Lazy loading**: Components chỉ load khi cần
- **Memoization**: Cache expensive calculations
- **Efficient re-renders**: Avoid unnecessary re-renders
- **Image optimization**: Lazy load images, proper sizing

### Example Optimized Component:
```jsx
class PostPreview extends Component {
  // Memoize expensive calculations
  get formattedContent() {
    if (this._lastContent === this.props.content) {
      return this._formattedContent;
    }
    
    this._lastContent = this.props.content;
    this._formattedContent = this.processContent(this.props.content);
    return this._formattedContent;
  }

  render() {
    // Only re-render when necessary
    return <div>{this.formattedContent}</div>;
  }
}
```