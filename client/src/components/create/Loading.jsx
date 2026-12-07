import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Progress } from "@/components/ui/progress";

const Loading = ({ loading, progress }) => (
  <AlertDialog open={loading}>
    <AlertDialogContent className="max-w-md">
      <AlertDialogHeader>
        <AlertDialogTitle className="sr-only">Generating course</AlertDialogTitle>
        <AlertDialogDescription asChild>
          <div className="flex flex-col items-center py-8 text-center">
            <span className="relative grid size-16 place-items-center">
              <span className="absolute inset-0 animate-ping rounded-full bg-primary/20" />
              <span className="size-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
            </span>
            <p className="mt-6 font-semibold text-foreground">{progress ? "Writing your chapters" : "Drafting your outline"}</p>
            <p className="mt-1 text-sm text-muted-foreground">Please keep this tab open until it finishes.</p>
            {progress && (
              <div className="mt-6 w-full max-w-xs">
                <Progress value={(progress.done / progress.total) * 100} aria-label="Chapters written" />
                <p className="mt-2 text-sm tabular-nums text-muted-foreground">{progress.done} of {progress.total} chapters written</p>
              </div>
            )}
          </div>
        </AlertDialogDescription>
      </AlertDialogHeader>
    </AlertDialogContent>
  </AlertDialog>
);

export default Loading;
