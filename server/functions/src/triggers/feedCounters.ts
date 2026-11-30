import {getFirestore} from "firebase-admin/firestore";
import {
  onDocumentDeleted,
  onDocumentWritten,
} from "firebase-functions/v2/firestore";
import {deletePostChildren, recountPost} from "../services/feed";

/** Keeps reactionCount in step with the reactions subcollection. */
export const onPostReactionWritten = onDocumentWritten(
  "groups/{groupId}/posts/{postId}/reactions/{reactorId}",
  async (event) => {
    await recountPost(getFirestore(), event.params.groupId,
      event.params.postId, "reactions");
  },
);

/** Keeps commentCount in step with the comments subcollection. */
export const onPostCommentWritten = onDocumentWritten(
  "groups/{groupId}/posts/{postId}/comments/{commentId}",
  async (event) => {
    await recountPost(getFirestore(), event.params.groupId,
      event.params.postId, "comments");
  },
);

/** Removes a deleted post's reactions and comments. */
export const onPostDeleted = onDocumentDeleted(
  "groups/{groupId}/posts/{postId}",
  async (event) => {
    await deletePostChildren(getFirestore(), event.params.groupId,
      event.params.postId);
  },
);
