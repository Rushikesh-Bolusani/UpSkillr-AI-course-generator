import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApi } from "@/lib/api";

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })
    : "Never";

const AdminUsers = () => {
  const api = useApi();
  const [users, setUsers] = useState();
  const [error, setError] = useState("");

  useEffect(() => {
    if (!api.isLoaded) return;
    const load = () =>
      api.get("/admin/users").then(
        (data) => { setUsers(data); setError(""); },
        (e) => setError(e.message)
      );
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, [api]);

  if (error) return <p className="text-red-500">{error}</p>;
  if (!users) return <p>Loading...</p>;

  return (
    <div className="p-4">
      <h1 className="text-xl font-bold mb-4">Registered Users</h1>
      <div className="overflow-auto max-h-[400px]">
        <Table>
          <TableCaption>Total User: {users.length}</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">Profile Image</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Created At</TableHead>
              <TableHead>Last SignIn</TableHead>
              <TableHead className="text-right">Role</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell>
                  <img className="rounded-md" src={user.imageUrl} width={44} height={44} alt="" />
                </TableCell>
                <TableCell>{user.name}</TableCell>
                <TableCell><a href={`mailto:${user.email}`}>{user.email}</a></TableCell>
                <TableCell>{formatDate(user.createdAt)}</TableCell>
                <TableCell>{formatDate(user.lastSignInAt)}</TableCell>
                <TableCell className="text-right">
                  {user.isAdmin ? <Button>Admin</Button> : "User"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default AdminUsers;
