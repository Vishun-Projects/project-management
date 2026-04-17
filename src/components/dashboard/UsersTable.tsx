import { useState } from "react";
import { GraphUser } from "@/types/user";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Eye, User, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";

interface UsersTableProps {
  users: GraphUser[];
  onViewDetails: (email: string) => void;
  isLoading?: boolean;
}

const UsersTable = ({ users, onViewDetails, isLoading }: UsersTableProps) => {
  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 10;
  
  const totalPages = Math.ceil(users.length / pageSize);
  const paginatedUsers = users.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  const handleNext = () => {
    if (currentPage < totalPages - 1) setCurrentPage(p => p + 1);
  };

  const handlePrevious = () => {
    if (currentPage > 0) setCurrentPage(p => p - 1);
  };

  return (
    <Card className="w-full border-border shadow-md">
      <CardHeader className="pb-3 px-6">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl font-bold flex items-center gap-2">
              <User className="h-5 w-5 text-primary" /> Directory Users
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">Listing recently active organization members ({pageSize} per page)</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="px-3 py-1 bg-primary/5 text-primary border-primary/20">
              {users.length} Users Total
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-[80px] pl-6">Sr. No</TableHead>
                <TableHead className="w-[280px]">Display Name</TableHead>
                <TableHead>Email / Principal Name</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right pr-6">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={6} className="py-8 text-center animate-pulse text-muted-foreground">
                      Loading users directory...
                    </TableCell>
                  </TableRow>
                ))
              ) : paginatedUsers.length > 0 ? (
                paginatedUsers.map((user, index) => (
                  <TableRow key={user.id} className="hover:bg-muted/30 transition-colors">
                    <TableCell className="pl-6 font-medium text-muted-foreground">
                      {currentPage * pageSize + index + 1}
                    </TableCell>
                    <TableCell className="font-medium">
                      <div className="flex flex-col">
                        <span>{user.displayName}</span>
                        <span className="text-xs text-muted-foreground font-normal">{user.jobTitle || "No Title"}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {user.mail || user.userPrincipalName}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex px-2 py-1 rounded-md bg-muted text-xs font-medium">
                        {user.department || "Organization"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.accountEnabled ? "success" : "destructive" as any} className="text-[10px] uppercase tracking-wider">
                        {user.accountEnabled ? "Active" : "Disabled"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-8 hover:bg-primary hover:text-primary-foreground transition-all flex items-center gap-2"
                        onClick={() => onViewDetails(user.mail || user.userPrincipalName)}
                      >
                        <Eye className="h-3.5 w-3.5" /> View Details
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="py-20 text-center">
                    <div className="flex flex-col items-center justify-center space-y-3">
                      <div className="p-4 rounded-full bg-muted">
                        <User className="h-8 w-8 text-muted-foreground" />
                      </div>
                      <p className="text-muted-foreground">No users found in directory.</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
      {totalPages > 1 && (
        <CardFooter className="px-6 py-4 border-t border-border flex items-center justify-between bg-muted/20">
          <div className="text-sm text-muted-foreground">
            Showing <span className="font-medium text-foreground">{currentPage * pageSize + 1}</span> to <span className="font-medium text-foreground">{Math.min((currentPage + 1) * pageSize, users.length)}</span> of <span className="font-medium text-foreground">{users.length}</span> users
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrevious}
              disabled={currentPage === 0}
              className="h-8"
            >
              <ChevronLeft className="h-4 w-4 mr-1" /> Previous
            </Button>
            <div className="flex items-center gap-1 mx-2">
              {Array.from({ length: totalPages }).map((_, i) => (
                <Button
                  key={i}
                  variant={currentPage === i ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentPage(i)}
                  className="h-8 w-8 p-0"
                >
                  {i + 1}
                </Button>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleNext}
              disabled={currentPage === totalPages - 1}
              className="h-8"
            >
              Next <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </CardFooter>
      )}
    </Card>
  );
};

export default UsersTable;
