import { timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";

import {
  adminUserRecord,
  adminUsersList,
  userInputs,
  userParams,
  usersFilter,
} from "../schema/user.schema.js";
import { userService as service } from "../services/user.service.js";
import { docs, userSample } from "./user.route-support.js";

export function userQueryProcedures() {
  return {
    usersList: authenticatedProcedure
      .meta(
        restRoute(
          "GET",
          "/admin/users",
          "User",
          docs("List users", { items: [userSample], total: 1, limit: 25, offset: 0 }),
        ),
      )
      .input(userInputs.usersList.clientSchema)
      .output(timestateResponseSchema(adminUsersList))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "admin.usersList" }, userInputs.usersList, input, (req) =>
          service.listUsers(context, usersFilter.parse(req.query)),
        ),
      ),
    userGet: authenticatedProcedure
      .meta(restRoute("GET", "/admin/users/{id}", "User", docs("Get user", userSample)))
      .input(userInputs.userGet.clientSchema)
      .output(timestateResponseSchema(adminUserRecord))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "admin.userGet" }, userInputs.userGet, input, (req) =>
          service.getUser(context, userParams.parse(req.params).id),
        ),
      ),
  };
}
