package org.yearup.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.yearup.models.Profile;
import org.yearup.models.User;
import org.yearup.service.ProductService;
import org.yearup.service.ProfileService;
import org.yearup.service.UserService;

import java.security.Principal;

@RestController
@RequestMapping("profile")
@CrossOrigin
@PreAuthorize("hasRole('USER')")
public class ProfileController {
    private final ProfileService profileService;
    private final UserService userService;

    public ProfileController(ProfileService profileService, UserService userService) {
        this.profileService = profileService;
        this.userService = userService;
    }

    private int getUserId(Principal principal) {
        User user = userService.getByUserName(principal.getName());
        return user.getId();
    }

    @GetMapping("")
    public ResponseEntity<Profile> getProfile(Principal principal) {
        Profile profile = profileService.getByUserId(getUserId(principal));

        if (profile == null) {
             return ResponseEntity.notFound().build();
         }

        return ResponseEntity.ok(profile);
    }

    @PutMapping("")
    public Profile updateProfile(@RequestBody Profile profile, Principal principal) {
        //userId comes from the login, never the request body
        return profileService.update(getUserId(principal), profile);
    }
}
