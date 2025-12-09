import React, { Component } from 'react';
import { Plus } from 'lucide-react';
class ConnectAccountButton extends Component {
    render() {
        const { onClick } = this.props;
        return (
            <button
                onClick={onClick}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors shadow-sm"
            >
                <Plus size={18} />
                <span>Connect Account</span>
            </button>
        );
    }
}
export default ConnectAccountButton;
