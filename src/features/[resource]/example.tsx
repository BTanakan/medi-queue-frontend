// "use client";

// import { useState, type FormEvent } from "react";

// export default function ResourcePage() {
//   const { data: resources = [], isPending, isError } = useResources();

//   const { create, update, remove } = useResourceMutations();

//   const [form, setForm] = useState<CreateResourceRequest>({
//     name: "",
//     description: "",
//   });

//   const [editingId, setEditingId] = useState<number | null>(null);

//   const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
//     e.preventDefault();

//     if (editingId !== null) {
//       update.mutate(
//         { id: editingId, payload: form },
//         { onSuccess: resetForm }
//       );
//     } else {
//       create.mutate(form, { onSuccess: resetForm });
//     }
//   };

//   const handleEdit = (resource: Resource) => {
//     setEditingId(resource.id);
//     setForm({
//       name: resource.name,
//       description: resource.description,
//     });
//   };

//   const handleDelete = (id: number) => {
//     if (window.confirm("ต้องการลบข้อมูลนี้หรือไม่?")) {
//       remove.mutate(id);
//     }
//   };

//   const resetForm = () => {
//     setEditingId(null);
//     setForm({ name: "", description: "" });
//   };

//   if (isPending) return <p>Loading...</p>;
//   if (isError) return <p>Something went wrong.</p>;

//   return (
//     <div className="space-y-6">
//       <h1 className="text-2xl font-bold">Resource Management</h1>

//       {/* Create / Update Form */}
//       <form onSubmit={handleSubmit} className="space-y-3">
//         <input
//           value={form.name}
//           onChange={(e) =>
//             setForm({ ...form, name: e.target.value })
//           }
//           placeholder="Name"
//           required
//           className="border p-2"
//         />

//         <input
//           value={form.description}
//           onChange={(e) =>
//             setForm({ ...form, description: e.target.value })
//           }
//           placeholder="Description"
//           className="border p-2"
//         />

//         <button type="submit" disabled={create.isPending || update.isPending}>
//           {editingId !== null ? "Update" : "Create"}
//         </button>

//         {editingId !== null && (
//           <button type="button" onClick={resetForm}>
//             Cancel
//           </button>
//         )}
//       </form>

//       {/* Resource List */}
//       <table className="w-full border">
//         <thead>
//           <tr>
//             <th className="border p-2">ID</th>
//             <th className="border p-2">Name</th>
//             <th className="border p-2">Description</th>
//             <th className="border p-2">Actions</th>
//           </tr>
//         </thead>

//         <tbody>
//           {resources.map((resource) => (
//             <tr key={resource.id}>
//               <td className="border p-2">{resource.id}</td>
//               <td className="border p-2">{resource.name}</td>
//               <td className="border p-2">{resource.description}</td>
//               <td className="space-x-2 border p-2">
//                 <button onClick={() => handleEdit(resource)}>
//                   Edit
//                 </button>
//                 <button onClick={() => handleDelete(resource.id)}>
//                   Delete
//                 </button>
//               </td>
//             </tr>
//           ))}

//           {resources.length === 0 && (
//             <tr>
//               <td colSpan={4} className="p-4 text-center">
//                 No data found.
//               </td>
//             </tr>
//           )}
//         </tbody>
//       </table>
//     </div>
//   );
// }
