# React Toastify Quick Guide

## 🚀 Quick Start

### Import Toast

```javascript
import { toast } from "react-toastify";
```

### Show Notifications

**Success:**

```javascript
toast.success("Operation successful!");
```

**Error:**

```javascript
toast.error("Something went wrong!");
```

**Info:**

```javascript
toast.info("Here's some information");
```

**Warning:**

```javascript
toast.warning("Please be careful");
```

**Default:**

```javascript
toast("This is a notification");
```

## 🎯 Common Patterns

### Authentication Flow

```javascript
const handleLogin = async () => {
  try {
    const data = await login({ email, password }).unwrap();
    dispatch(setCredentials({ user: data, token: data.token }));
    toast.success("Login successful! Redirecting...");
    router.push("/dashboard");
  } catch (err) {
    toast.error(err?.data?.message || "Login failed");
  }
};
```

### Form Validation

```javascript
const handleSubmit = (e) => {
  e.preventDefault();

  if (!email) {
    toast.error("Email is required");
    return;
  }

  if (!password) {
    toast.error("Password is required");
    return;
  }

  // Submit form...
  toast.success("Form submitted!");
};
```

### API Errors

```javascript
const [create, { isLoading }] = useCreateMutation();

const handleCreate = async (data) => {
  try {
    await create(data).unwrap();
    toast.success("Created successfully!");
  } catch (err) {
    const message = err?.data?.message || "Failed to create";
    toast.error(message);
  }
};
```

## 🎨 Advanced Usage

### Custom Toast with Action

```javascript
toast.success("Item deleted!", {
  autoClose: 3000,
  onClick: () => console.log("Toast clicked"),
});
```

### Prevent Auto-close

```javascript
toast.info("Important notification", {
  autoClose: false,
});
```

### Pause on Hover

```javascript
// Already configured in ToastProvider
toast.success("Hover to pause");
```

### Custom Position

```javascript
toast.success("Bottom notification", {
  position: "bottom-right",
});
```

### Multiple Toasts

```javascript
toast.info("First");
toast.info("Second");
toast.info("Third");
// All display together
```

## 📋 Default Configuration

From `lib/toast.tsx`:

- **Position:** top-right
- **Auto-close:** 5000ms (5 seconds)
- **Hide Progress Bar:** No
- **Close on Click:** Yes
- **Draggable:** Yes
- **Pause on Hover:** Yes
- **Theme:** Light

## 🔧 Customization

To change global settings, modify `ToastContainer` in `lib/toast.tsx`:

```typescript
<ToastContainer
  position="top-right" // Change position
  autoClose={5000} // Change delay (ms)
  hideProgressBar={false} // Show/hide progress
  newestOnTop={false} // Stack order
  closeOnClick // Click to dismiss
  rtl={false} // Right-to-left
  pauseOnFocusLoss // Pause when window loses focus
  draggable // Allow dragging
  pauseOnHover // Pause when hovering
  theme="light" // light | dark | colored
/>
```

## 📍 Position Options

- `top-left`
- `top-right` ← Default
- `top-center`
- `bottom-left`
- `bottom-right`
- `bottom-center`

## 🎭 Theme Options

- `light` ← Default (uses current background)
- `dark` (dark background)
- `colored` (uses color for background - green for success, red for error, etc.)

## ⏱️ Time Options

```javascript
// Auto-close after 3 seconds
toast.success("Success", { autoClose: 3000 });

// Never auto-close
toast.success("Permanent", { autoClose: false });

// Default (5 seconds)
toast.success("Default");
```

## 🚫 Preventing Multiple Toasts

```javascript
const [lastToastTime, setLastToastTime] = useState(0);

const showToast = (message, type = "info") => {
  const now = Date.now();
  if (now - lastToastTime > 1000) {
    // 1 second delay
    if (type === "error") toast.error(message);
    if (type === "success") toast.success(message);
    setLastToastTime(now);
  }
};
```

## 💡 Best Practices

1. **Use appropriate types:**

   ```javascript
   toast.success("Item created"); // ✓ Good
   toast.error("Failed"); // ✓ Good
   toast("Something happened"); // ✗ Avoid
   ```

2. **Be specific with messages:**

   ```javascript
   toast.error("Email already exists"); // ✓ Good
   toast.error("Error"); // ✗ Unclear
   ```

3. **Show feedback immediately:**

   ```javascript
   // ✓ Good - show feedback before redirect
   toast.success("Login successful!");
   setTimeout(() => router.push("/dashboard"), 500);

   // ✗ Bad - no feedback
   router.push("/dashboard");
   ```

4. **Don't overuse notifications:**

   ```javascript
   // ✓ Good - only important messages
   if (error) toast.error(error);

   // ✗ Bad - too many toasts
   toast.success("Clicked button");
   toast.info("Loading data");
   toast.info("Loaded");
   ```

5. **Handle all error states:**
   ```javascript
   try {
     await api.call();
     toast.success("Success!");
   } catch (err) {
     // Always show error feedback
     toast.error(err.message || "Something went wrong");
   }
   ```

## 🔄 Real-world Example

```javascript
"use client";
import { useState } from "react";
import { toast } from "react-toastify";
import { useCreateMutation } from "@/lib/features/api/api";

export default function CreateForm() {
  const [formData, setFormData] = useState({});
  const [create, { isLoading }] = useCreateMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate
    if (!formData.name) {
      toast.error("Name is required");
      return;
    }

    try {
      // Show loading state
      const loadingToastId = toast.loading("Creating...");

      // Make API call
      const result = await create(formData).unwrap();

      // Dismiss loading toast
      toast.dismiss(loadingToastId);

      // Show success
      toast.success("Created successfully!");

      // Reset form
      setFormData({});

      // Redirect
      setTimeout(() => router.push("/list"), 1000);
    } catch (err) {
      // Dismiss loading if still showing
      toast.dismiss();

      // Show error
      toast.error(err?.data?.message || "Failed to create. Please try again.");
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        placeholder="Enter name"
      />
      <button type="submit" disabled={isLoading}>
        {isLoading ? "Creating..." : "Create"}
      </button>
    </form>
  );
}
```

## 🎓 Summary

- ✅ Import from `react-toastify`
- ✅ Use `toast.success()`, `toast.error()`, etc.
- ✅ Configured globally in `lib/toast.tsx`
- ✅ Works in all components (wrapped by ToastProvider)
- ✅ No need to create individual toast states
- ✅ Replaces all alert() functions

Happy toasting! 🎉
