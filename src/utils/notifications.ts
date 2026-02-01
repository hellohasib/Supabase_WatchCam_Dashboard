type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastOptions {
    duration?: number;
}

let toastContainer: HTMLDivElement | null = null;

const getToastContainer = (): HTMLDivElement => {
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.id = 'toast-container';
        toastContainer.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 10px;
    `;
        document.body.appendChild(toastContainer);
    }
    return toastContainer;
};

const getToastColor = (type: ToastType): string => {
    const colors = {
        success: 'hsl(142, 76%, 45%)',
        error: 'hsl(0, 84%, 60%)',
        warning: 'hsl(38, 92%, 50%)',
        info: 'hsl(200, 90%, 55%)'
    };
    return colors[type];
};

export const showToast = (message: string, type: ToastType = 'info', options: ToastOptions = {}): void => {
    const { duration = 3000 } = options;
    const container = getToastContainer();

    const toast = document.createElement('div');
    toast.style.cssText = `
    background: ${getToastColor(type)};
    color: white;
    padding: 12px 20px;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    font-family: 'Inter', sans-serif;
    font-size: 14px;
    font-weight: 500;
    min-width: 250px;
    max-width: 400px;
    animation: slideIn 0.3s ease-out;
  `;
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease-in';
        setTimeout(() => {
            container.removeChild(toast);
        }, 300);
    }, duration);
};

// Add CSS animations
if (!document.getElementById('toast-animations')) {
    const style = document.createElement('style');
    style.id = 'toast-animations';
    style.textContent = `
    @keyframes slideIn {
      from {
        transform: translateX(400px);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }
    
    @keyframes slideOut {
      from {
        transform: translateX(0);
        opacity: 1;
      }
      to {
        transform: translateX(400px);
        opacity: 0;
      }
    }
  `;
    document.head.appendChild(style);
}
