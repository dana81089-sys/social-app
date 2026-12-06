import { Button, Modal, ModalBody, ModalFooter, ModalHeader } from "flowbite-react";
import axios from "axios";
import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Swal from "sweetalert2";
import type { Post } from "./Interfaces/Posts";

type UpdatePostProps = {
  post: Post;
};

export function UpdatePost({ post }: UpdatePostProps) {
  const [openModal, setOpenModal] = useState(false);
  const [body, setBody] = useState(post.body ?? "");
  const [image, setImage] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const queryClient = useQueryClient();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!body.trim() && !image && !post.image) {
      await Swal.fire("Add text or an image", "A post cannot be empty.", "warning");
      return;
    }

    const formData = new FormData();
    if (body.trim()) formData.append("body", body.trim());
    if (image) formData.append("image", image);

    setIsSaving(true);
    try {
      const { data } = await axios.put(
        `https://route-posts.routemisr.com/posts/${post._id}`,
        formData,
        { headers: { Authorization: `Bearer ${localStorage.getItem("userToken")}` } },
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["posts"] }),
        queryClient.invalidateQueries({ queryKey: ["postDetails", post._id] }),
      ]);
      setOpenModal(false);
      await Swal.fire("Post updated", data?.message ?? "Your changes were saved.", "success");
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message ?? error.message
        : "Could not update the post.";
      await Swal.fire("Update failed", message, "error");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <span
        role="button"
        tabIndex={0}
        onClick={(event) => {
          event.stopPropagation();
          setOpenModal(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") setOpenModal(true);
        }}
      >
        Edit Post
      </span>
      <Modal show={openModal} onClose={() => setOpenModal(false)}>
        <ModalHeader>Edit post</ModalHeader>
        <form onSubmit={handleSubmit}>
          <ModalBody>
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={5}
              placeholder="What's on your mind?"
              className="w-full rounded-lg border border-gray-300 p-3"
            />
            {post.image && !image && (
              <img src={post.image} alt="Current post" className="mt-3 max-h-64 rounded-lg object-contain" />
            )}
            <label className="mt-3 block text-sm font-medium">
              Replace image
              <input
                type="file"
                accept="image/*"
                onChange={(event) => setImage(event.target.files?.[0] ?? null)}
                className="mt-1 block w-full text-sm"
              />
            </label>
            {image && <p className="mt-1 text-sm text-gray-600">Selected: {image.name}</p>}
          </ModalBody>
          <ModalFooter>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Saving…" : "Save changes"}
            </Button>
            <Button color="alternative" type="button" onClick={() => setOpenModal(false)} disabled={isSaving}>
              Cancel
            </Button>
          </ModalFooter>
        </form>
      </Modal>
    </>
  );
}
