import Group from "../models/Group.js";
import { checkObjectId } from "../validation.js";

// For every route with a group id in the URL. Finds the group AND checks it
// belongs to the logged-in user. Someone else's group gets the same 404 as a
// group that does not exist, so nobody can tell whether an id is real.
export async function loadGroup(req, res, next) {
  const idCheck = checkObjectId(req.params.id);
  if (idCheck.error) {
    return res.status(400).json({ error: idCheck.error });
  }

  const group = await Group.findOne({ _id: req.params.id, owner: req.user.id });
  if (!group) {
    return res.status(404).json({ error: "Group not found" });
  }

  req.group = group;
  next();
}
