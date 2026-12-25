
package com.placement.portal.dto;

import com.placement.portal.enums.Role;
import com.placement.portal.enums.AccountStatus;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserResponse {

    private Long id;

    private String name;

    private String email;

    private String phone;

    private Role role;

    private AccountStatus status;

    private boolean emailVerified;
}
