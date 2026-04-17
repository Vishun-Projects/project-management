import { CalendarEvent } from "@/types/user";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, Video, MapPin } from "lucide-react";
import { format } from "date-fns";

interface Props {
  events: CalendarEvent[];
}

const CalendarTab = ({ events }: Props) => (
  <Card className="border-border shadow-sm">
    <CardHeader>
      <CardTitle className="text-lg flex items-center gap-2">
        <Calendar className="h-5 w-5 text-primary" /> Upcoming Events
      </CardTitle>
    </CardHeader>
    <CardContent className="space-y-4">
      {events.map((event) => (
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
      {events.length === 0 && <p className="text-center text-muted-foreground py-8">No upcoming events</p>}
    </CardContent>
  </Card>
);

export default CalendarTab;
