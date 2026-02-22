import React from 'react';

export function Topbar() {
    return (
        <header className="h-12 border-b border-border bg-card/50 backdrop-blur-sm flex items-center px-6 z-10 w-full">
            <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                ENVISIONGRID — Risk Intelligence Platform
            </span>
        </header>
    );
}
