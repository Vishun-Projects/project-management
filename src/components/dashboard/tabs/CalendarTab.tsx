import { CalendarEvent } from "@/types/user";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, Video, MapPin } from "lucide-react";
import { format } from "date-fns";

interface Props {
  events: CalendarEvent[];
  isLoading?: boolean;
}

const CalendarTab = ({ events, isLoading }: Props) => (
  <Card className="border-border shadow-sm">
    <CardHeader>
      <CardTitle className="text-lg flex items-center gap-2">
        <Calendar className="h-5 w-5 text-primary" /> Upcoming Events
      </CardTitle>
    </CardHeader>
    <CardContent className="space-y-4">
      {isLoading && (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-start justify-between p-4 rounded-lg bg-muted/30 border border-border animate-pulse">
              <div className="space-y-2 flex-1">
                <div className="h-4 w-1/3 bg-muted rounded" />
                <div className="h-3 w-1/2 bg-muted/60 rounded" />
              </div>
              <div className="h-8 w-16 bg-muted rounded ml-4" />
            </div>
          ))}
        </div>
      )}
      {!isLoading && events.map((event) => (
        <div key={event.id} className="flex items-start justify-between p-4 rounded-lg bg-muted/50 border border-border">
          <div className="space-y-1">
            <h4 className="font-semibold text-card-foreground">{event.subject}</h4>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {format(new Date(event.start.dateTime), "MMM dd, h:mm a")} - {format(new Date(event.end.dateTime), "h:mm a")}
              </span>
              {event.location?.displayName && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />{event.location.displayName}
                </span>
              )}
            </div>
          </div>
          {event.onlineMeeting?.joinUrl ? (
            <Button size="sm" variant="outline" asChild>
              <a href={event.onlineMeeting.joinUrl} target="_blank" rel="noopener noreferrer">
                <Video className="h-3.5 w-3.5 mr-1" /> Join
              </a>
            </Button>
          ) : (
            <Badge variant="secondary">In-Person</Badge>
          )}
        </div>
      ))}
      {!isLoading && events.length === 0 && <p className="text-center text-muted-foreground py-8">No upcoming events</p>}
    </CardContent>
  </Card>
);

export default CalendarTab;
