"use client";

import React, { useState } from "react";
import { GraphUser } from "@/types/user";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, User } from "lucide-react";
import { Button } from "@/components/ui/button";

interface UsersTableProps {
  users: GraphUser[];
  onViewDetails: (email: string) => void;
  isLoading?: boolean;
}

const UsersTable = ({ users, onViewDetails, isLoading }: UsersTableProps) => {
  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 12;
  
  const totalPages = Math.ceil(users.length / pageSize);
  const paginatedUsers = users.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  const handleNext = () => {
    if (currentPage < totalPages - 1) setCurrentPage(p => p + 1);
  };

  const handlePrevious = () => {
    if (currentPage > 0) setCurrentPage(p => p - 1);
  };

  return (
    <div className="bg-background">
      <div className="divide-y divide-border border-y border-border">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="p-6 animate-pulse bg-muted/5 flex gap-6 items-center">
              <div className="w-8 h-8 rounded-full bg-muted" />
              <div className="space-y-2 flex-1">
                <div className="h-4 w-32 bg-muted rounded" />
                <div className="h-3 w-48 bg-muted rounded" />
              </div>
            </div>
          ))
        ) : paginatedUsers.length > 0 ? (
          paginatedUsers.map((user, index) => (
            <div 
              key={user.id} 
              onClick={() => onViewDetails(user.mail || user.userPrincipalName)}
              className="p-6 hover:bg-muted/30 transition-all flex gap-6 items-start cursor-pointer group"
            >
              <div className="text-[12px] font-medium text-muted-foreground w-8 shrink-0 pt-0.5">
                {(currentPage * pageSize + index + 1).toString().padStart(2, '0')}
              </div>
              <div className="flex-1 space-y-1 min-w-0">
                <div className="flex items-center gap-3">
                  <h4 className="text-[14px] font-medium text-foreground group-hover:underline underline-offset-4 decoration-muted-foreground/30">{user.displayName}</h4>
                  <Badge variant="secondary" className="text-[9px] px-1.5 py-0 bg-muted text-muted-foreground border-none font-medium uppercase tracking-tight">
                    {user.department || "General"}
                  </Badge>
                  {!user.accountEnabled && (
                    <Badge variant="destructive" className="text-[9px] px-1.5 py-0 uppercase tracking-tight">Disabled</Badge>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
                  <span className="font-medium text-foreground/70">{user.jobTitle || "Standard Member"}</span>
                  <span className="opacity-50">•</span>
                  <span>{user.mail || user.userPrincipalName}</span>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="p-20 text-center space-y-2 opacity-50">
            <User className="h-6 w-6 mx-auto text-muted-foreground" />
            <p className="text-[13px] font-medium">No directory members found</p>
          </div>
        )}
      </div>

      {/* Minimal Pagination */}
      {totalPages > 1 && (
        <div className="p-6 flex items-center justify-between border-t border-border">
          <div className="text-[12px] text-muted-foreground font-medium">
            Showing <span className="text-foreground">{currentPage * pageSize + 1}</span> to <span className="text-foreground">{Math.min((currentPage + 1) * pageSize, users.length)}</span> of <span className="text-foreground">{users.length}</span>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={handlePrevious}
              disabled={currentPage === 0}
              className="h-8 text-[12px] font-medium hover:bg-muted"
            >
              <ChevronLeft className="h-3.5 w-3.5 mr-1" /> Previous
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleNext}
              disabled={currentPage === totalPages - 1}
              className="h-8 text-[12px] font-medium hover:bg-muted"
            >
              Next <ChevronRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersTable;
